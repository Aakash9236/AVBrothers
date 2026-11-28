import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { ProductQueryDto } from '../products/dto/product.dto';
import { Public } from '../../core/decorators/public.decorator';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(private search: SearchService) {}

  @Get()
  @Public()
  find(@Query() query: ProductQueryDto) {
    return this.search.search(query);
  }

  @Get('suggestions')
  @Public()
  suggestions(@Query('q') q: string) {
    return this.search.suggestions(q || '');
  }
}
