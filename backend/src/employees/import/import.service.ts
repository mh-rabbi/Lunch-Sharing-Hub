import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../audit/audit.service';
import { AuthUser } from '../../common/types/auth-user';
import { hashPassword } from '../../common/utils/password.util';
import { PrismaService } from '../../prisma/prisma.service';
import {
  csvCell,
  IMPORT_HEADERS,
  parseImportFile,
  UploadedFile,
  validateRows,
  ValidatedRow,
} from './import-parser';
import {
  BulkImportResultDto,
  ImportBatchDetailDto,
  ImportBatchDto,
} from './import.dto';

const BATCH_SELECT = {
  id: true,
  fileName: true,
  totalRows: true,
  successfulRows: true,
  failedRows: true,
  createdAt: true,
  uploader: { select: { enrollId: true, name: true } },
} satisfies Prisma.ImportBatchSelect;

@Injectable()
export class ImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  template(): string {
    return `${IMPORT_HEADERS.join(',')}\n`;
  }

  async import(
    admin: AuthUser,
    file: UploadedFile | undefined,
    dryRun: boolean,
  ): Promise<BulkImportResultDto> {
    const parsed = await parseImportFile(file);
    const fileName = file!.originalname.slice(0, 255);

    const existing = await this.prisma.employee.findMany({
      where: {
        OR: [
          { enrollId: { in: parsed.map((r) => r.enrollId).filter(Boolean) } },
          { email: { in: parsed.map((r) => r.email).filter(Boolean) } },
        ],
      },
      select: { enrollId: true, email: true },
    });
    const rows = validateRows(parsed, {
      enrollIds: new Set(existing.map((e) => e.enrollId)),
      emails: new Set(existing.map((e) => e.email)),
    });

    const valid = rows.filter((r) => r.valid);
    const invalid = rows.filter((r) => !r.valid);
    const summary = {
      fileName,
      totalRows: rows.length,
      validRows: valid.length,
      duplicateRows: invalid.filter((r) => r.errors.some((e) => e.duplicate))
        .length,
      rows,
    };

    if (dryRun) {
      return {
        dryRun,
        ...summary,
        importedRows: 0,
        failedRows: invalid.length,
      };
    }

    // One hash for the shared default password (each user re-hashes on first change).
    const passwordHash = await hashPassword(
      this.config.getOrThrow<string>('DEFAULT_EMPLOYEE_PASSWORD'),
    );

    const { batchId, importedRows } = await this.prisma.$transaction(
      async (tx) => {
        const created = valid.length
          ? await tx.employee.createMany({
              data: valid.map((r) => ({
                name: r.name,
                email: r.email,
                enrollId: r.enrollId,
                passwordHash,
                mustChangePassword: true,
              })),
              skipDuplicates: true, // race safety: never overwrite existing records
            })
          : { count: 0 };

        const batch = await tx.importBatch.create({
          data: {
            uploadedBy: admin.id,
            fileName,
            totalRows: rows.length,
            successfulRows: created.count,
            failedRows: rows.length - created.count,
            errors: invalid as unknown as Prisma.InputJsonValue,
          },
        });
        await this.audit.log(
          {
            actorId: admin.id,
            action: 'BULK_IMPORT',
            entityType: 'import_batch',
            entityId: batch.id,
            metadata: {
              fileName,
              totalRows: rows.length,
              successfulRows: created.count,
              failedRows: rows.length - created.count,
            },
          },
          tx,
        );
        return { batchId: batch.id, importedRows: created.count };
      },
    );

    return {
      dryRun,
      batchId,
      ...summary,
      importedRows,
      failedRows: rows.length - importedRows,
    };
  }

  async listBatches(): Promise<ImportBatchDto[]> {
    const batches = await this.prisma.importBatch.findMany({
      select: BATCH_SELECT,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return batches.map(({ uploader, ...b }) => ({
      ...b,
      uploadedBy: uploader,
    }));
  }

  async getBatch(id: string): Promise<ImportBatchDetailDto> {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id },
      select: { ...BATCH_SELECT, errors: true },
    });
    if (!batch) {
      throw new NotFoundException({
        code: 'IMPORT_NOT_FOUND',
        message: 'Import batch not found.',
      });
    }
    const { uploader, errors, ...rest } = batch;
    return {
      ...rest,
      uploadedBy: uploader,
      errors: (errors ?? []) as unknown as ValidatedRow[],
    };
  }

  async errorReportCsv(id: string): Promise<string> {
    const { errors } = await this.getBatch(id);
    const lines = [['Row', ...IMPORT_HEADERS, 'Errors'].join(',')];
    for (const r of errors) {
      lines.push(
        [
          r.row,
          r.name,
          r.email,
          r.enrollId,
          r.errors.map((e) => e.message).join('; '),
        ]
          .map(csvCell)
          .join(','),
      );
    }
    return `${lines.join('\n')}\n`;
  }
}
