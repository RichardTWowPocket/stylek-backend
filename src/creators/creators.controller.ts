import {
  Controller,
  Get,
  Put,
  Body,
  Query,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { CreatorsService } from './creators.service';
import { UpdateCreatorDto } from './dto/update-creator.dto';
import { UpdatePlatformsDto } from './dto/update-platforms.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { ApplicationQueryDto } from '../applications/dto/application-query.dto';
import { ApplicationsService } from '../applications/applications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Creators')
@Controller('creators')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class CreatorsController {
  constructor(
    private readonly creatorsService: CreatorsService,
    private readonly applicationsService: ApplicationsService,
  ) {}

  @Get('me')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get current creator profile' })
  @ApiResponse({
    status: 200,
    description: 'Creator profile retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorProfile(@CurrentUser() user: JwtUser) {
    return this.creatorsService.getCreatorProfile(user.id);
  }

  @Put('me')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update creator profile' })
  @ApiResponse({
    status: 200,
    description: 'Creator profile updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async updateCreatorProfile(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateCreatorDto,
  ) {
    return this.creatorsService.updateCreatorProfile(user.id, dto);
  }

  @Put('me/platforms')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update creator platforms' })
  @ApiResponse({
    status: 200,
    description: 'Creator platforms updated successfully',
  })
  @ApiResponse({ status: 400, description: 'At least one platform is required or multiple primary platforms' })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async updatePlatforms(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdatePlatformsDto,
  ) {
    return this.creatorsService.updatePlatforms(user.id, dto);
  }

  @Put('me/bank')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update creator bank information' })
  @ApiResponse({
    status: 200,
    description: 'Bank information updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async updateBankInfo(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateBankDto,
  ) {
    return this.creatorsService.updateBankInfo(user.id, dto);
  }

  @Get('me/applications')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get creator applications' })
  @ApiResponse({
    status: 200,
    description: 'Applications retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorApplications(
    @CurrentUser() user: JwtUser,
    @Query() query: ApplicationQueryDto,
  ) {
    return this.applicationsService.getCreatorApplications(user.id, query);
  }

  @Get('me/campaigns')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get creator campaigns (accepted applications)' })
  @ApiResponse({
    status: 200,
    description: 'Campaigns retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorCampaigns(@CurrentUser() user: JwtUser) {
    return this.creatorsService.getCreatorCampaigns(user.id);
  }

  @Get('me/tasks')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get creator tasks' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by task status' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, description: 'Items per page' })
  @ApiResponse({
    status: 200,
    description: 'Tasks retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorTasks(
    @CurrentUser() user: JwtUser,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.creatorsService.getCreatorTasks(user.id, { status, page, pageSize });
  }

  @Get('me/campaigns/summary')
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: 'Get creator campaign summary' })
  @ApiResponse({
    status: 200,
    description: 'Campaign summary retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async getCreatorCampaignSummary(@CurrentUser() user: JwtUser) {
    return this.creatorsService.getCreatorCampaignSummary(user.id);
  }

  @Get(':id/public')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get creator public profile (for brand view)' })
  @ApiParam({ name: 'id', description: 'Creator ID' })
  @ApiResponse({
    status: 200,
    description: 'Creator public profile retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Creator profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getCreatorPublicProfile(
    @CurrentUser() user: JwtUser,
    @Param('id') creatorId: string,
  ) {
    return this.creatorsService.getCreatorPublicProfile(creatorId);
  }
}

