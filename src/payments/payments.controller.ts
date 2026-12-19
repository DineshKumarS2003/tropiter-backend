import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({
    summary: 'Mark / upsert a payment after SDK success (student app)',
  })
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentsService.ingest(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List my payments' })
  listMine(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: ListPaymentsQueryDto,
  ) {
    return this.paymentsService.listMine(user.sub, query);
  }

  @Get(':paymentId')
  @ApiOperation({ summary: 'Get one of my payments by id or transactionId' })
  getMine(
    @CurrentUser() user: AuthUserPayload,
    @Param('paymentId') paymentId: string,
  ) {
    return this.paymentsService.getMine(user.sub, paymentId);
  }
}
