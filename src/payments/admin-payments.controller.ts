import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ListPaymentsQueryDto } from './dto/list-payments-query.dto';
import { PaymentsService } from './payments.service';

@ApiTags('admin-payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/payments')
export class AdminPaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @ApiOperation({ summary: 'List payments with filters and pagination' })
  list(@Query() query: ListPaymentsQueryDto) {
    return this.paymentsService.adminList(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Payments page summary cards' })
  summary() {
    return this.paymentsService.summary();
  }

  @Get(':paymentId')
  @ApiOperation({ summary: 'Get one payment' })
  getOne(@Param('paymentId') paymentId: string) {
    return this.paymentsService.adminGet(paymentId);
  }

  @Post(':paymentId/receipt')
  @ApiOperation({ summary: 'Queue payment receipt email' })
  receipt(@Param('paymentId') paymentId: string) {
    return this.paymentsService.queueReceipt(paymentId);
  }
}
