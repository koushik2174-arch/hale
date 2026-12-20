import { AskReply, AskRequest } from '@hale/contracts';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../../../shared/http/zod-validation.pipe';
import { CurrentUserId } from '../../identity';
import { AskHale } from '../application/ask-hale';

@Controller('ask')
export class AskController {
  constructor(private readonly askHale: AskHale) {}

  @Post()
  @HttpCode(200)
  // Each question can use the AI's free quota; ten a minute is plenty for a conversation.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async ask(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(AskRequest)) body: AskRequest,
  ): Promise<AskReply> {
    return AskReply.parse(await this.askHale.execute(userId, body.question));
  }
}
