import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { BrandsService } from './brands.service';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { UpdateChannelsDto } from './dto/update-channels.dto';
import { VerifyRequestDto } from './dto/verify-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Brands')
@Controller('brands')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get('me')
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get current brand profile' })
  @ApiResponse({
    status: 200,
    description: 'Brand profile retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getBrandProfile(@CurrentUser() user: JwtUser) {
    return this.brandsService.getBrandProfile(user.id);
  }

  @Put('me')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update brand profile' })
  @ApiResponse({
    status: 200,
    description: 'Brand profile updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async updateBrandProfile(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateBrandDto,
  ) {
    return this.brandsService.updateBrandProfile(user.id, dto);
  }

  @Put('me/channels')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update brand channels' })
  @ApiResponse({
    status: 200,
    description: 'Brand channels updated successfully',
  })
  @ApiResponse({ status: 400, description: 'At least one channel is required' })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async updateChannels(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateChannelsDto,
  ) {
    return this.brandsService.updateChannels(user.id, dto);
  }

  @Post('me/verify-request')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request brand verification' })
  @ApiResponse({
    status: 201,
    description: 'Verification request submitted successfully',
  })
  @ApiResponse({ status: 400, description: 'Brand is already verified' })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async requestVerification(
    @CurrentUser() user: JwtUser,
    @Body() dto: VerifyRequestDto,
  ) {
    return this.brandsService.requestVerification(user.id, dto);
  }

  @Get('me/campaigns')
  @Roles(UserRole.BRAND)
  @ApiOperation({ summary: 'Get all campaigns for current brand' })
  @ApiResponse({
    status: 200,
    description: 'Campaigns retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Brand profile not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async getBrandCampaigns(@CurrentUser() user: JwtUser) {
    return this.brandsService.getBrandCampaigns(user.id);
  }
}

