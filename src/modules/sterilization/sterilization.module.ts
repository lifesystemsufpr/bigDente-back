import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { StudentSterilizationUnitsController } from './student-sterilization-units.controller';
import { StudentSterilizationUnitsService } from './student-sterilization-units.service';
import { SterilizationOperationsController } from './sterilization-operations.controller';
import { SterilizationOperationsService } from './sterilization-operations.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [StudentSterilizationUnitsController, SterilizationOperationsController],
  providers: [
    StudentSterilizationUnitsService,
    SterilizationOperationsService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class SterilizationModule {}
