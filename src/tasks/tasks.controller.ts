import {
  Controller,
  Get,
  Post,
  Param,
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
  ApiParam,
} from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { SubmitDraftDto } from './dto/submit-draft.dto';
import { SubmitLiveDto } from './dto/submit-live.dto';
import { ReviewDraftDto } from './dto/review-draft.dto';
import { ReviewLiveDto } from './dto/review-live.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator';
import { RequestId } from '../common/decorators/request-id.decorator';
import { JwtUser } from '../common/types/jwt-user.type';
import { UserRole } from '@prisma/client';

@ApiTags('Tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth('JWT-auth')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get task details' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Task details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  async getTaskById(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
  ) {
    return this.tasksService.getTaskById(user.id, taskId);
  }

  @Post(':id/submit-draft')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit draft content for review' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Draft submitted successfully',
  })
  @ApiResponse({ status: 404, description: 'Task or Creator profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid task status or campaign does not require pre-approval' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async submitDraft(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: SubmitDraftDto,
  ) {
    return this.tasksService.submitDraft(user.id, taskId, dto);
  }

  @Post(':id/submit-live')
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit live content' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Live content submitted successfully',
  })
  @ApiResponse({ status: 404, description: 'Task or Creator profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid task status or draft not approved' })
  @ApiResponse({ status: 403, description: 'Forbidden - CREATOR role required' })
  async submitLive(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: SubmitLiveDto,
  ) {
    return this.tasksService.submitLive(user.id, taskId, dto);
  }

  @Post(':id/review-draft')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Review draft content' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Draft reviewed successfully',
  })
  @ApiResponse({ status: 404, description: 'Task or Brand profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid task status' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async reviewDraft(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: ReviewDraftDto,
  ) {
    return this.tasksService.reviewDraft(user.id, taskId, dto);
  }

  @Post(':id/review-live')
  @Roles(UserRole.BRAND)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Review live content' })
  @ApiParam({ name: 'id', description: 'Task ID' })
  @ApiResponse({
    status: 200,
    description: 'Live content reviewed successfully',
  })
  @ApiResponse({ status: 404, description: 'Task or Brand profile not found' })
  @ApiResponse({ status: 400, description: 'Invalid task status' })
  @ApiResponse({ status: 403, description: 'Forbidden - BRAND role required' })
  async reviewLive(
    @CurrentUser() user: JwtUser,
    @Param('id') taskId: string,
    @Body() dto: ReviewLiveDto,
    @IdempotencyKey() idempotencyKey?: string,
    @RequestId() requestId?: string,
  ) {
    return this.tasksService.reviewLive(user.id, taskId, dto, idempotencyKey, requestId);
  }
}

