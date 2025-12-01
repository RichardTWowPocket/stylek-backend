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
import { ApplicationsService } from './applications.service';
import { ApplyCampaignDto } from './dto/apply-campaign.dto';
import { ApplicationQueryDto } from './dto/application-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Applications')
@Controller('campaigns/:campaignId/applications')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Apply to a campaign' })
  @ApiParam({ name: 'campaignId', description: 'Campaign ID' })
  @ApiResponse({
    status: 201,
    description: 'Application submitted successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign or Creator profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid application data or already applied' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async applyToCampaign(
    @CurrentUser() user: JwtUser,
    @Param('campaignId') campaignId: string,
    @Body() dto: ApplyCampaignDto,
  ) {
    return this.applicationsService.applyToCampaign(user.id, campaignId, dto);
  }

  @Get()
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get applicants for a campaign (paginated)' })
  @ApiParam({ name: 'campaignId', description: 'Campaign ID' })
  @ApiResponse({
    status: 200,
    description: 'Applicants retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Campaign or Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getCampaignApplicants(
    @CurrentUser() user: JwtUser,
    @Param('campaignId') campaignId: string,
    @Query() query: ApplicationQueryDto,
  ) {
    return this.applicationsService.getCampaignApplicants(user.id, campaignId, query);
  }

  @Post(':applicationId/accept')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept an application and generate tasks' })
  @ApiParam({ name: 'campaignId', description: 'Campaign ID' })
  @ApiParam({ name: 'applicationId', description: 'Application ID' })
  @ApiResponse({
    status: 200,
    description: 'Application accepted and tasks generated successfully',
  })
  @ApiResponse({ status: 404, description: 'Application or Campaign not found' })
  @ApiResponse({ status: 400, description: 'Cannot accept application with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async acceptApplication(
    @CurrentUser() user: JwtUser,
    @Param('campaignId') campaignId: string,
    @Param('applicationId') applicationId: string,
  ) {
    return this.applicationsService.acceptApplication(user.id, campaignId, applicationId);
  }

  @Post(':applicationId/reject')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject an application' })
  @ApiParam({ name: 'campaignId', description: 'Campaign ID' })
  @ApiParam({ name: 'applicationId', description: 'Application ID' })
  @ApiResponse({
    status: 200,
    description: 'Application rejected successfully',
  })
  @ApiResponse({ status: 404, description: 'Application or Campaign not found' })
  @ApiResponse({ status: 400, description: 'Cannot reject application with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async rejectApplication(
    @CurrentUser() user: JwtUser,
    @Param('campaignId') campaignId: string,
    @Param('applicationId') applicationId: string,
  ) {
    return this.applicationsService.rejectApplication(user.id, campaignId, applicationId);
  }

  @Post(':applicationId/waitlist')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Waitlist an application' })
  @ApiParam({ name: 'campaignId', description: 'Campaign ID' })
  @ApiParam({ name: 'applicationId', description: 'Application ID' })
  @ApiResponse({
    status: 200,
    description: 'Application waitlisted successfully',
  })
  @ApiResponse({ status: 404, description: 'Application or Campaign not found' })
  @ApiResponse({ status: 400, description: 'Cannot waitlist application with current status' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async waitlistApplication(
    @CurrentUser() user: JwtUser,
    @Param('campaignId') campaignId: string,
    @Param('applicationId') applicationId: string,
  ) {
    return this.applicationsService.waitlistApplication(user.id, campaignId, applicationId);
  }
}

