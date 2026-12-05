import { Module } from '@nestjs/common';
import { TestimonialsController } from './testimonials.controller.js';

@Module({ controllers: [TestimonialsController] })
export class TestimonialsModule {}
