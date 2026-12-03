import {
  Body,
  Controller,
  Get,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { PurchasesService } from './purchases.service';

@ApiTags('lecture-notes-purchase')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lecture-notes/purchase')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @ApiOperation({ summary: 'Get my lecture notes purchase status' })
  getMine(@CurrentUser() user: AuthUserPayload) {
    return this.purchasesService.getMine(user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Record lecture notes purchase after payment' })
  async createMine(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreatePurchaseDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.purchasesService.createMine(
      user.sub,
      user.email,
      dto,
    );
    res.status(result.statusCode);
    return result.body;
  }
}
