import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import type { Response } from 'express';
import { CurrentUser, Roles } from '../common/decorators/auth.decorators';
import type { AuthUser } from '../common/types/auth-user';
import {
  CreateEmployeeDto,
  EmployeeDto,
  EmployeeListDto,
  ListEmployeesQueryDto,
  UpdateEmployeeDto,
  UpdateEmployeeStatusDto,
} from './dto/employee.dto';
import { EmployeesService } from './employees.service';
import { IMPORT_MAX_BYTES } from './import/import-parser';
import type { UploadedFile as ImportFile } from './import/import-parser';
import {
  BulkImportQueryDto,
  BulkImportResultDto,
  ImportBatchDetailDto,
  ImportBatchDto,
} from './import/import.dto';
import { ImportService } from './import/import.service';

@ApiTags('Admin · Employees')
@Roles(Role.ADMIN)
@Controller('admin/employees')
export class EmployeesController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly importer: ImportService,
  ) {}

  /** List/search employees (Enroll ID, name, email). */
  @Get()
  list(@Query() q: ListEmployeesQueryDto): Promise<EmployeeListDto> {
    return this.employees.list(q);
  }

  /** Create one employee with the default password (must change on first login). */
  @Post()
  create(
    @CurrentUser() admin: AuthUser,
    @Body() dto: CreateEmployeeDto,
  ): Promise<EmployeeDto> {
    return this.employees.create(admin, dto);
  }

  /** Download the bulk import CSV template. */
  @Get('import-template')
  @ApiProduces('text/csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header(
    'Content-Disposition',
    'attachment; filename="employee-import-template.csv"',
  )
  template(): string {
    return this.importer.template();
  }

  /**
   * Bulk import employees from .csv / .xlsx (max 1 MB, 1000 rows).
   * Columns: Employee Name, Email, Enroll. Use `dryRun=true` to preview first.
   * Invalid rows never block valid ones; existing records are never overwritten.
   */
  @Post('bulk-import')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: IMPORT_MAX_BYTES, files: 1 },
    }),
  )
  bulkImport(
    @CurrentUser() admin: AuthUser,
    @Query() q: BulkImportQueryDto,
    @UploadedFile() file: ImportFile | undefined,
  ): Promise<BulkImportResultDto> {
    return this.importer.import(admin, file, q.dryRun);
  }

  /** Import history (latest 100). */
  @Get('imports')
  imports(): Promise<ImportBatchDto[]> {
    return this.importer.listBatches();
  }

  /** One import batch with its failed rows. */
  @Get('imports/:id')
  importDetail(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ImportBatchDetailDto> {
    return this.importer.getBatch(id);
  }

  /** Download failed rows of an import as CSV. */
  @Get('imports/:id/errors.csv')
  @ApiProduces('text/csv')
  async importErrors(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const csv = await this.importer.errorReportCsv(id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="import-${id}-errors.csv"`,
    );
    return csv;
  }

  /** Update name, email or Enroll ID (never the password). */
  @Patch(':id')
  update(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
  ): Promise<EmployeeDto> {
    return this.employees.update(admin, id, dto);
  }

  /** Activate / deactivate. Deactivation ends the employee's sessions immediately. */
  @Patch(':id/status')
  setStatus(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeStatusDto,
  ): Promise<EmployeeDto> {
    return this.employees.setStatus(admin, id, dto.isActive);
  }
}
