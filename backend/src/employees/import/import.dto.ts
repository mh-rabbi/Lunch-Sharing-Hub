import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { toBoolean } from '../../common/utils/transforms';

export class BulkImportQueryDto {
  /** true = validate and preview only (nothing is saved). Default false. */
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  dryRun: boolean = false;
}

export class ImportRowErrorDto {
  field!: string;
  message!: string;
  duplicate?: boolean;
}

export class ImportRowDto {
  row!: number;
  name!: string;
  email!: string;
  enrollId!: string;
  valid!: boolean;
  errors!: ImportRowErrorDto[];
}

export class BulkImportResultDto {
  dryRun!: boolean;
  /** Set when dryRun = false. */
  batchId?: string;
  fileName!: string;
  totalRows!: number;
  validRows!: number;
  /** Rows actually created (0 on dry run). */
  importedRows!: number;
  failedRows!: number;
  duplicateRows!: number;
  rows!: ImportRowDto[];
}

export class ImportBatchDto {
  id!: string;
  fileName!: string;
  totalRows!: number;
  successfulRows!: number;
  failedRows!: number;
  createdAt!: Date;
  uploadedBy!: { enrollId: string; name: string };
}

export class ImportBatchDetailDto extends ImportBatchDto {
  errors!: ImportRowDto[];
}
