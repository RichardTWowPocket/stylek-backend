import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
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
  ApiQuery,
} from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignQueryDto } from './dto/campaign-query.dto';
import { InviteCreatorDto } from './dto/invite-creator.dto';
import { TasksService } from '../tasks/tasks.service';
import { WalletService } from '../wallet/wallet.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator';
import { RequestId } from '../common/decorators/request-id.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Campaigns')
@Controller('campaigns')
export class CampaignsController {
  constructor(
    private readonly campaignsService: CampaignsService,
    private readonly tasksService: TasksService,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Discover campaigns (public/CREATOR) - Cached' })
  @ApiResponse({
    status: 200,
    description: 'Campaigns retrieved successfully (cached for 30-60 seconds)',
  })
  async discoverCampaigns(@Query() query: CampaignQueryDto) {
    // Validate limit
    if (query.limit && query.limit > 50) {
      query.limit = 50; // Enforce max limit
    }
    return this.campaignsService.discoverCampaigns(query);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get campaign details' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiResponse({
    status: 200,
    description: 'Campaign details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  async getCampaignById(@Param('id') campaignId: string) {
    return this.campaignsService.getCampaignById(campaignId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new campaign' })
  @ApiResponse({
    status: 201,
    description: 'Campaign created successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid campaign data' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async createCampaign(
    @CurrentUser() user: JwtUser,
    @Body() dto: CreateCampaignDto,
  ) {
    return this.campaignsService.createCampaign(user.id, dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a campaign' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiResponse({
    status: 200,
    description: 'Campaign updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  @ApiResponse({ status: 400, description: 'Cannot update campaign with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async updateCampaign(
    @CurrentUser() user: JwtUser,
    @Param('id') campaignId: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.campaignsService.updateCampaign(user.id, campaignId, dto);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a campaign (DRAFT → OPEN)' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiResponse({
    status: 200,
    description: 'Campaign published successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  @ApiResponse({ status: 400, description: 'Cannot publish campaign with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async publishCampaign(
    @CurrentUser() user: JwtUser,
    @Param('id') campaignId: string,
    @IdempotencyKey() idempotencyKey?: string,
    @RequestId() requestId?: string,
  ) {
    return this.campaignsService.publishCampaign(user.id, campaignId, idempotencyKey, requestId);
  }

  @Get(':id/tasks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get all tasks for a campaign' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by task status' })
  @ApiQuery({ name: 'platform', required: false, description: 'Filter by platform' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by creator name' })
  @ApiResponse({
    status: 200,
    description: 'Tasks retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign or Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getCampaignTasks(
    @CurrentUser() user: JwtUser,
    @Param('id') campaignId: string,
    @Query('status') status?: string,
    @Query('platform') platform?: string,
    @Query('search') search?: string,
  ) {
    return this.tasksService.getCampaignTasks(user.id, campaignId, { status, platform, search });
  }

  @Post(':id/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete campaign and unlock remaining funds' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiResponse({
    status: 200,
    description: 'Campaign completed and remaining funds unlocked',
  })
  @ApiResponse({ status: 404, description: 'Campaign not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async completeCampaign(
    @CurrentUser() user: JwtUser,
    @Param('id') campaignId: string,
    @RequestId() requestId?: string,
  ) {
    return this.campaignsService.completeCampaign(user.id, campaignId, requestId);
  }

  @Post(':id/invite')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth('JWT-auth')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Invite a creator to a campaign' })
  @ApiParam({ name: 'id', description: 'Campaign ID' })
  @ApiResponse({
    status: 201,
    description: 'Creator invited successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign or Creator not found' })
  @ApiResponse({ status: 400, description: 'Invalid invitation data or creator already invited' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async inviteCreator(
    @CurrentUser() user: JwtUser,
    @Param('id') campaignId: string,
    @Body() dto: InviteCreatorDto,
  ) {
    return this.campaignsService.inviteCreator(user.id, campaignId, dto);
  }
}


