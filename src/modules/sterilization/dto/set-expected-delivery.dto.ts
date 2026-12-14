import { Type } from 'class-transformer';
import { IsDate, IsOptional, IsString, MaxLength } from 'class-validator';

export class SetExpectedDeliveryDto {
  @Type(() => Date)
  @IsDate()
  expectedSterilizationDeliveryAt!: Date;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}