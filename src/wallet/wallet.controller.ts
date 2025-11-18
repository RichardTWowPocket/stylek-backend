import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { TopUpRequestDto } from './dto/topup-request.dto';
import { BrandTransactionQueryDto, CreatorTransactionQueryDto } from './dto/transaction-query.dto';
import { AdminTopUpQueryDto } from './dto/admin-topup-query.dto';
import { RejectTopUpDto } from './dto/reject-topup.dto';
import { WithdrawalRequestDto } from './dto/withdrawal-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Wallet')
@Controller('wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('brand/topups')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request top-up for brand wallet' })
  @ApiResponse({
    status: 201,
    description: 'Top-up request created successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid amount' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async requestTopUp(
    @CurrentUser() user: JwtUser,
    @Body() dto: TopUpRequestDto,
  ) {
    return this.walletService.requestTopUp(user.id, dto);
  }

  @Get('brand/transactions')
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get brand wallet transactions' })
  @ApiResponse({
    status: 200,
    description: 'Transactions retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getBrandTransactions(
    @CurrentUser() user: JwtUser,
    @Query() query: BrandTransactionQueryDto,
  ) {
    return this.walletService.getBrandTransactions(user.id, query);
  }

  @Get('creator')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get creator wallet balance and transactions' })
  @ApiResponse({
    status: 200,
    description: 'Wallet information retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorWallet(
    @CurrentUser() user: JwtUser,
    @Query() query: CreatorTransactionQueryDto,
  ) {
    return this.walletService.getCreatorWallet(user.id, query);
  }

  @Post('creator/withdrawals')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request withdrawal' })
  @ApiResponse({
    status: 201,
    description: 'Withdrawal request created successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid amount or insufficient balance' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async requestWithdrawal(
    @CurrentUser() user: JwtUser,
    @Body() dto: WithdrawalRequestDto,
  ) {
    return this.walletService.requestWithdrawal(user.id, dto);
  }
}

