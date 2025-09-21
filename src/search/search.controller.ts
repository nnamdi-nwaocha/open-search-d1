import { Controller, Get, Query } from '@nestjs/common';
import { SearchService } from './search.service';

@Controller('search')
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Get()
  find(@Query() query: any) {
    return this.search.search({
      q: query.q,
      phrase: query.phrase,
      tags: query.tags ? [].concat(query.tags) : undefined,
      category: query.category,
      featured: query.featured === 'true' ? true : query.featured === 'false' ? false : undefined,
      sort: query.sort,
      page: query.page ? Number(query.page) : undefined,
      pageSize: query.pageSize ? Number(query.pageSize) : undefined,
    });
  }
}
