import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ROLE } from '../users/entities/role.enum';
import { SetExpectedDeliveryDto } from './dto/set-expected-delivery.dto';
import { UpdateUnitStatusDto } from './dto/update-unit-status.dto';
import { SterilizationOperationsService } from './sterilization-operations.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLE.OPERADOR, ROLE.ADMIN)
@Controller('sterilization/units')
export class SterilizationOperationsController {
  constructor(private readonly service: SterilizationOperationsService) {}

  @Post(':code/receive')
  @HttpCode(HttpStatus.OK)
  receive(@CurrentUser() user: JwtPayload, @Param('code') code: string) {
    return this.service.receive(code, user.sub);
  }

  @Post(':code/deliver')
  @HttpCode(HttpStatus.OK)
  deliver(@CurrentUser() user: JwtPayload, @Param('code') code: string) {
    return this.service.deliver(code, user.sub);
  }

  @Patch(':code/status')
  updateStatus(
    @CurrentUser() user: JwtPayload,
    @Param('code') code: string,
    @Body() dto: UpdateUnitStatusDto,
  ) {
    return this.service.updateStatus(code, user.sub, dto);
  }

  @Patch(':code/expected-delivery')
  setExpectedDelivery(
    @CurrentUser() user: JwtPayload,
    @Param('code') code: string,
    @Body() dto: SetExpectedDeliveryDto,
  ) {
    return this.service.setExpectedDelivery(code, user.sub, dto);
  }
}