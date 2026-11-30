import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { API_PREFIX, configureApp, setupSwagger } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const swagger = process.env.SWAGGER_ENABLED !== 'false';
  if (swagger) setupSwagger(app);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  Logger.log(`API listening on port ${port} (/${API_PREFIX})`, 'Bootstrap');
  if (swagger) Logger.log('Swagger UI at /api/docs', 'Bootstrap');
}
void bootstrap();
