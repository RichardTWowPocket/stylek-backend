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
import { WalletService } from '../wallet/wallet.service';
import { AdminService } from './admin.service';
import { AdminTopUpQueryDto } from '../wallet/dto/admin-topup-query.dto';
import { RejectTopUpDto } from '../wallet/dto/reject-topup.dto';
import { AdminWithdrawalQueryDto } from '../wallet/dto/admin-withdrawal-query.dto';
import { RejectWithdrawalDto } from '../wallet/dto/reject-withdrawal.dto';
import { AdminBrandsQueryDto } from './dto/admin-brands-query.dto';
import { AdminCreatorsQueryDto } from './dto/admin-creators-query.dto';
import { AdminCampaignsQueryDto } from './dto/admin-campaigns-query.dto';
import { VerifyBrandDto } from './dto/verify-brand.dto';
import { SuspendUserDto } from './dto/suspend-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator';
import { RequestId } from '../common/decorators/request-id.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly walletService: WalletService,
    private readonly adminService: AdminService,
  ) {}

  @Get('topups')
  @ApiOperation({ summary: 'Get top-up requests (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Top-up requests retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getTopUpRequests(@Query() query: AdminTopUpQueryDto) {
    return this.walletService.getTopUpRequests(query);
  }

  @Post('topups/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve top-up request (Admin only)' })
  @ApiParam({ name: 'id', description: 'Top-up request ID' })
  @ApiResponse({
    status: 200,
    description: 'Top-up request approved successfully',
  })
  @ApiResponse({ status: 404, description: 'Top-up request not found' })
  @ApiResponse({ status: 400, description: 'Cannot approve top-up with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async approveTopUp(
    @CurrentUser() user: JwtUser,
    @Param('id') topUpId: string,
    @IdempotencyKey() idempotencyKey?: string,
    @RequestId() requestId?: string,
  ) {
    return this.walletService.approveTopUp(user.id, topUpId, idempotencyKey, requestId);
  }

  @Post('topups/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject top-up request (Admin only)' })
  @ApiParam({ name: 'id', description: 'Top-up request ID' })
  @ApiResponse({
    status: 200,
    description: 'Top-up request rejected successfully',
  })
  @ApiResponse({ status: 404, description: 'Top-up request not found' })
  @ApiResponse({ status: 400, description: 'Cannot reject top-up with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async rejectTopUp(
    @CurrentUser() user: JwtUser,
    @Param('id') topUpId: string,
    @Body() dto: RejectTopUpDto,
  ) {
    return this.walletService.rejectTopUp(user.id, topUpId, dto);
  }

  @Get('withdrawals')
  @ApiOperation({ summary: 'Get withdrawal requests (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Withdrawal requests retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getWithdrawalRequests(@Query() query: AdminWithdrawalQueryDto) {
    return this.walletService.getWithdrawalRequests(query);
  }

  @Post('withdrawals/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve withdrawal request (Admin only)' })
  @ApiParam({ name: 'id', description: 'Withdrawal request ID' })
  @ApiResponse({
    status: 200,
    description: 'Withdrawal request approved successfully',
  })
  @ApiResponse({ status: 404, description: 'Withdrawal request not found' })
  @ApiResponse({ status: 400, description: 'Cannot approve withdrawal with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async approveWithdrawal(
    @CurrentUser() user: JwtUser,
    @Param('id') withdrawalId: string,
    @Body() body: { externalRef?: string },
    @IdempotencyKey() idempotencyKey?: string,
    @RequestId() requestId?: string,
  ) {
    return this.walletService.approveWithdrawal(user.id, withdrawalId, body.externalRef, idempotencyKey, requestId);
  }

  @Post('withdrawals/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject withdrawal request (Admin only)' })
  @ApiParam({ name: 'id', description: 'Withdrawal request ID' })
  @ApiResponse({
    status: 200,
    description: 'Withdrawal request rejected successfully',
  })
  @ApiResponse({ status: 404, description: 'Withdrawal request not found' })
  @ApiResponse({ status: 400, description: 'Cannot reject withdrawal with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async rejectWithdrawal(
    @CurrentUser() user: JwtUser,
    @Param('id') withdrawalId: string,
    @Body() dto: RejectWithdrawalDto,
  ) {
    return this.walletService.rejectWithdrawal(user.id, withdrawalId, dto);
  }

  @Get('brands')
  @ApiOperation({ summary: 'Get brands (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Brands retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getBrands(@Query() query: AdminBrandsQueryDto) {
    return this.adminService.getBrands(query);
  }

  @Post('brands/:id/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify or reject brand (Admin only)' })
  @ApiParam({ name: 'id', description: 'Brand ID' })
  @ApiResponse({
    status: 200,
    description: 'Brand verification status updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async verifyBrand(
    @Param('id') brandId: string,
    @Body() dto: VerifyBrandDto,
  ) {
    return this.adminService.verifyBrand(brandId, dto);
  }

  @Get('creators')
  @ApiOperation({ summary: 'Get creators (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Creators retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getCreators(@Query() query: AdminCreatorsQueryDto) {
    return this.adminService.getCreators(query);
  }

  @Post('users/:id/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend or unsuspend user (Admin only)' })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User suspension status updated successfully',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'Cannot suspend admin users' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async suspendUser(
    @Param('id') userId: string,
    @Body() dto: SuspendUserDto,
  ) {
    return this.adminService.suspendUser(userId, dto);
  }

  @Get('campaigns')
  @ApiOperation({ summary: 'Get campaigns (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Campaigns retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getCampaigns(@Query() query: AdminCampaignsQueryDto) {
    return this.adminService.getCampaigns(query);
  }

  @Get('logs/wallet')
  @ApiOperation({ summary: 'Get wallet transaction logs (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Wallet logs retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getWalletLogs(
    @Query('type') type?: 'brand' | 'creator' | 'all',
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getWalletLogs({ type, page, limit });
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get admin dashboard summary' })
  @ApiResponse({
    status: 200,
    description: 'Admin summary retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getAdminSummary() {
    return this.adminService.getAdminSummary();
  }

  @Get('brands/:id')
  @ApiOperation({ summary: 'Get brand detail (Admin only)' })
  @ApiParam({ name: 'id', description: 'Brand ID' })
  @ApiResponse({
    status: 200,
    description: 'Brand detail retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getBrandDetail(@Param('id') brandId: string) {
    return this.adminService.getBrandDetail(brandId);
  }

  @Get('users')
  @ApiOperation({ summary: 'Get users (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - ADMIN role required' })
  async getUsers(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getUsers({ role, status, search, page, limit });
  }
}

