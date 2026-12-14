import { IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { SterilizationStatus } from '../../../generated/prisma/client';

// SUBMITTED e DELIVERED têm endpoints próprios (receive / deliver)
export const OPERATOR_TARGET_STATUSES: SterilizationStatus[] = [
  SterilizationStatus.COMPLETED,
  SterilizationStatus.ERROR,
  SterilizationStatus.CANCELLED,
  SterilizationStatus.PENDING, // reprocessar após ERROR
];

export class UpdateUnitStatusDto {
  @IsIn(OPERATOR_TARGET_STATUSES)
  status!: SterilizationStatus;

  // obrigatório quando status = ERROR
  @ValidateIf((o: UpdateUnitStatusDto) => o.status === SterilizationStatus.ERROR)
  @IsString()
  @MinLength(5)
  errorReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}