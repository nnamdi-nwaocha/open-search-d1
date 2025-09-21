import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Client } from '@opensearch-project/opensearch';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [
    {
      provide: Client,
      useFactory: (cfg: ConfigService) => {
        const node = cfg.get<string>('OPENSEARCH_NODE', 'https://localhost:9200');
        const username = cfg.get<string>('OPENSEARCH_USERNAME', 'admin');
        const password = cfg.get<string>('OPENSEARCH_PASSWORD', 'GoGiga@_ChangeMe_123!');
        const sslVerify = cfg.get<string>('OPENSEARCH_SSL_VERIFY', 'false') === 'true';

        return new Client({
          node,
          auth: {
            username,
            password,
          },
          ssl: {
            rejectUnauthorized: sslVerify,
          },
        });
      },
      inject: [ConfigService],
    },
    SearchService,
  ],
  controllers: [SearchController],
  exports: [SearchService],
})
export class SearchModule {}
