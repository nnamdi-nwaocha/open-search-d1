import { Injectable } from '@nestjs/common';
import { Client } from '@opensearch-project/opensearch';

type SearchParams = {
    q?: string;
    phrase?: string;
    tags?: string[] | string;
    category?: string;
    featured?: boolean;
    sort?: 'relevance' | 'recent' | 'views';
    page?: number;
    pageSize?: number;
  };

@Injectable()
export class SearchService {
  private readonly indexAlias = 'content_current';
  constructor(private readonly os: Client) {}
  
  async search(params: SearchParams) {
    const {
      q = '',
      phrase,
      tags,
      category,
      featured,
      sort = 'relevance',
      page = 1,
      pageSize = 10,
    } = params;
  
    const must: any[] = [];
    const filter: any[] = [];
  
    if (q) {
      must.push({
        multi_match: {
          query: q,
          fields: ['title^3', 'body', 'tags^2'],
          fuzziness: 'AUTO',
          operator: 'and',
        },
      });
    }
    if (phrase) {
      must.push({
        match_phrase: { body: { query: phrase, slop: 2 } },
      });
    }
  
    const tagsArray = Array.isArray(tags) ? tags : tags ? [tags] : [];
    if (tagsArray.length) filter.push({ terms: { tags: tagsArray } });
    if (category) filter.push({ term: { category } });
    if (typeof featured === 'boolean') filter.push({ term: { isFeatured: featured } });
  
    const sortClause =
      sort === 'recent' ? [{ publishedAt: 'desc' }] :
      sort === 'views'  ? [{ views: 'desc' }] :
                          ['_score'];
  
    const size = Math.max(1, Math.min(pageSize, 50));
    const from = (Math.max(page, 1) - 1) * size;
  
    const body: Record<string, unknown> = {
      query: { bool: { must, filter } },
      sort: sortClause,
      from,
      size,
      track_total_hits: true,
      _source: ['id', 'title', 'tags', 'category', 'publishedAt', 'views'],
      highlight: {
        pre_tags: ['<mark>'],
        post_tags: ['</mark>'],
        fields: { title: {}, body: {} },
      },
    };
  
    const res = await this.os.search({ index: this.indexAlias, body });
    const raw = (res as any)?.body ?? {};
    const totalRaw = raw?.hits?.total;
    const total: number =
      typeof totalRaw === 'number' ? totalRaw :
      typeof totalRaw?.value === 'number' ? totalRaw.value : 0;
  
    const hits: any[] = raw?.hits?.hits ?? [];
    const items = hits
      .map((h) => {
        const src = h?._source;
        if (!src) return null;
        return {
          id: src.id,
          score: h?._score ?? null,
          title: src.title,
          tags: src.tags,
          category: src.category,
          publishedAt: src.publishedAt,
          views: src.views,
          highlight: h?.highlight,
        };
      })
      .filter(Boolean);
  
    return { total, hits: items };
  }
  
  

  // Upsert on create/update
  async indexDocument(doc: Record<string, any>) {
    await this.os.index({ index: this.indexAlias, id: doc.id, body: doc, refresh: 'wait_for' });
  }

  // Delete on remove
  async removeDocument(id: string) {
    await this.os.delete({ index: this.indexAlias, id, refresh: 'wait_for' });
  }
}
