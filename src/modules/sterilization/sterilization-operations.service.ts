import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, SterilizationStatus as S } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SetExpectedDeliveryDto } from './dto/set-expected-delivery.dto';
import { UpdateUnitStatusDto } from './dto/update-unit-status.dto';
import { canTransition } from './sterilization.transitions';

interface TransitionParams {
  code: string;
  userId: number;
  to: S;
  data: Prisma.SterilizationUnitUncheckedUpdateManyInput;
  note?: string | null;
  expectedDeliveryAt?: Date | null;
}

@Injectable()
export class SterilizationOperationsService {
  private readonly cycleHours: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.cycleHours = config.get<number>('STERILIZATION_CYCLE_HOURS', 24);
  }

  // Tarefa 2: PENDING → SUBMITTED
  receive(code: string, userId: number) {
    const now = new Date(); // horário do servidor
    const expected = new Date(now.getTime() + this.cycleHours * 3_600_000);
    return this.transition({
      code,
      userId,
      to: S.SUBMITTED,
      data: {
        submittedForSterilizationAt: now,
        expectedSterilizationDeliveryAt: expected,
        errorReason: null,
      },
      note: 'Recebida pela central',
      expectedDeliveryAt: expected,
    });
  }

  // Tarefa 4: COMPLETED → DELIVERED
  deliver(code: string, userId: number) {
    return this.transition({
      code,
      userId,
      to: S.DELIVERED,
      data: { sterilizationDeliveredAt: new Date() },
      note: 'Devolvida ao aluno',
    });
  }

  // Tarefa 3: COMPLETED / ERROR / CANCELLED / PENDING (reprocessar)
  updateStatus(code: string, userId: number, dto: UpdateUnitStatusDto) {
    let data: Prisma.SterilizationUnitUncheckedUpdateManyInput = {};

    switch (dto.status) {
      case S.COMPLETED:
        data = { errorReason: null };
        break;
      case S.ERROR:
        data = { errorReason: dto.errorReason };
        break;
      case S.PENDING: // retorno de ERROR: limpa o ciclo anterior
        data = {
          errorReason: null,
          submittedForSterilizationAt: null,
          expectedSterilizationDeliveryAt: null,
        };
        break;
      case S.CANCELLED:
        break;
    }

    return this.transition({
      code,
      userId,
      to: dto.status,
      data,
      note: dto.note ?? dto.errorReason ?? null,
    });
  }

  // Tarefa 3: ajustar previsão (só enquanto SUBMITTED)
  async setExpectedDelivery(
    code: string,
    userId: number,
    dto: SetExpectedDeliveryDto,
  ) {
    const normalized = this.normalize(code);
    const expected = dto.expectedSterilizationDeliveryAt;

    if (expected.getTime() <= Date.now()) {
      throw new BadRequestException('A previsão deve ser uma data futura');
    }

    return this.prisma.$transaction(async (tx) => {
      const unit = await tx.sterilizationUnit.findUnique({
        where: { code: normalized },
        select: { id: true, status: true },
      });
      if (!unit) throw new NotFoundException('Unidade não encontrada');
      if (unit.status !== S.SUBMITTED) {
        throw new ConflictException(
          `Só é possível alterar a previsão de unidades SUBMITTED (atual: ${unit.status})`,
        );
      }

      const { count } = await tx.sterilizationUnit.updateMany({
        where: { id: unit.id, status: S.SUBMITTED },
        data: { expectedSterilizationDeliveryAt: expected },
      });
      if (count === 0) {
        throw new ConflictException('Unidade alterada por outra requisição');
      }

      await tx.sterilizationStatusHistory.create({
        data: {
          unitId: unit.id,
          fromStatus: S.SUBMITTED,
          toStatus: S.SUBMITTED,
          changedByUserId: userId,
          note: dto.note ?? 'Previsão de entrega alterada',
          expectedDeliveryAt: expected,
        },
      });

      return tx.sterilizationUnit.findUniqueOrThrow({ where: { id: unit.id } });
    });
  }

  // ---------- núcleo atômico ----------
  private async transition(p: TransitionParams) {
    const code = this.normalize(p.code);

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.sterilizationUnit.findUnique({
        where: { code },
        select: { id: true, status: true },
      });
      if (!current) throw new NotFoundException('Unidade não encontrada');

      if (!canTransition(current.status, p.to)) {
        throw new ConflictException(
          `Transição inválida: ${current.status} → ${p.to}`,
        );
      }

      // WHERE com o status lido: se outro request mudou antes, count = 0
      const { count } = await tx.sterilizationUnit.updateMany({
        where: { id: current.id, status: current.status },
        data: { ...p.data, status: p.to },
      });
      if (count === 0) {
        throw new ConflictException('Unidade alterada por outra requisição');
      }

      await tx.sterilizationStatusHistory.create({
        data: {
          unitId: current.id,
          fromStatus: current.status,
          toStatus: p.to,
          changedByUserId: p.userId,
          note: p.note ?? null,
          expectedDeliveryAt: p.expectedDeliveryAt ?? null,
        },
      });

      return tx.sterilizationUnit.findUniqueOrThrow({
        where: { id: current.id },
      });
    });
  }

  private normalize(code: string) {
    return code.trim().toUpperCase();
  }
}