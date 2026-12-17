import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/guards/admin.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';
import {
  DauQueryDto,
  DauTrendQueryDto,
  WauQueryDto,
  WauTrendQueryDto,
} from './dto/analytics-query.dto';

@ApiTags('admin-analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dau')
  @ApiOperation({ summary: 'DAU for one date (UTC)' })
  dau(@Query() query: DauQueryDto) {
    return this.analyticsService.dau(query.date);
  }

  @Get('dau/trend')
  @ApiOperation({ summary: 'Daily DAU trend for a date range (UTC)' })
  dauTrend(@Query() query: DauTrendQueryDto) {
    return this.analyticsService.dauTrend(query.start, query.end);
  }

  @Get('wau')
  @ApiOperation({ summary: 'WAU ending on endDate (UTC)' })
  wau(@Query() query: WauQueryDto) {
    return this.analyticsService.wau(query.endDate);
  }

  @Get('wau/trend')
  @ApiOperation({ summary: 'Rolling weekly uniques trend' })
  wauTrend(@Query() query: WauTrendQueryDto) {
    return this.analyticsService.wauTrend(query.weeks);
  }

  @Get('user-distribution')
  @ApiOperation({ summary: 'Country and deviceType breakdowns' })
  userDistribution() {
    return this.analyticsService.userDistribution();
  }
}
