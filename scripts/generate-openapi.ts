import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { AppModule } from '../src/app.module';

async function generateOpenAPISpec() {
  const app = await NestFactory.create(AppModule, {
    logger: false,
  });

  const config = new DocumentBuilder()
    .setTitle('StyleK Indonesia API')
    .setDescription('API docs for StyleK MVP')
    .setVersion('1.0')
    .addServer('http://localhost:4000/api', 'Development Server')
    .addServer('https://api.stylek.id/api', 'Production Server')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Health', 'Health check endpoints')
    .addTag('Auth', 'Authentication endpoints')
    .addTag('Brands', 'Brand management endpoints')
    .addTag('Creators', 'Creator management endpoints')
    .addTag('Campaigns', 'Campaign management endpoints')
    .addTag('Applications', 'Campaign application endpoints')
    .addTag('Tasks', 'Creator task endpoints')
    .addTag('Wallet', 'Wallet and transaction endpoints')
    .addTag('Admin', 'Admin panel endpoints')
    .addTag('Notifications', 'Notification endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Write OpenAPI spec to file
  const outputPath = join(process.cwd(), 'openapi.json');
  writeFileSync(outputPath, JSON.stringify(document, null, 2), 'utf8');

  console.log(`✅ OpenAPI spec generated at: ${outputPath}`);

  await app.close();
  process.exit(0);
}

generateOpenAPISpec().catch((error) => {
  console.error('❌ Error generating OpenAPI spec:', error);
  process.exit(1);
});




