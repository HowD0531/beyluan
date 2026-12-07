import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';

/** 公開商品目錄，不需登入。 */
@ApiTags('catalog')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('categories')
  @ApiOperation({ summary: 'List categories' })
  findCategories() {
    return this.productsService.findCategories();
  }

  @Get('products')
  @ApiOperation({ summary: 'List published products' })
  findAll() {
    return this.productsService.findPublished();
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get published product by id' })
  findOne(@Param('id') id: string) {
    return this.productsService.findPublishedById(id);
  }
}
