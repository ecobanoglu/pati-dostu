import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from "@nestjs/common"
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger"
import { ZodResponse } from "nestjs-zod"

import type { AuthSession } from "../auth/auth.js"
import { CurrentSession, Roles } from "../auth/decorators.js"
import {
  AdminBreedListDto,
  AdminCityListDto,
  AdminDistrictListDto,
  AdminForumCategoryListDto,
  AdminPostCategoryListDto,
  AdminRejectionReasonListDto,
  AdminSpeciesListDto,
  CreateBreedDto,
  CreateForumCategoryDto,
  CreatePostCategoryDto,
  CreateRejectionReasonDto,
  CreateSpeciesDto,
  DictionaryCreatedDto,
  DictionaryIdParamDto,
  DictionaryOrderDto,
  DistrictDto,
  PostTypeQueryDto,
  UpdateBreedDto,
  UpdateForumCategoryDto,
  UpdatePostCategoryDto,
  UpdateRejectionReasonDto,
  UpdateSpeciesDto,
} from "./admin-dictionary.dto.js"
import { AdminDictionaryService } from "./admin-dictionary.service.js"

type S = AuthSession

/**
 * Admin › Sözlük (/admin/sozluk): türler ve ırklar, topluluk ve blog/haber kategorileri, il/ilçe, red gerekçeleri.
 * Okumalar sayılarla döner; yazmalar 201 (oluşturma: kimlik + adres parçası) ya da 204.
 */
@ApiTags("admin")
@ApiCookieAuth()
@Roles("admin")
@Controller("admin/dictionary")
export class AdminDictionaryController {
  constructor(private readonly dict: AdminDictionaryService) {}

  // --- Türler ve ırklar

  /** Türler. */
  @Get("species")
  @ApiOperation({ summary: "Türler (admin)" })
  @ZodResponse({ status: 200, type: AdminSpeciesListDto })
  species(): Promise<AdminSpeciesListDto> {
    return this.dict.species()
  }

  /** Tür ekle ("Melez / Bilinmiyor" ırkıyla). */
  @Post("species")
  @ApiOperation({ summary: "Tür ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createSpecies(@CurrentSession() s: S, @Body() body: CreateSpeciesDto): Promise<DictionaryCreatedDto> {
    return this.dict.createSpecies(s.user, body)
  }

  /** Türlerin sırası. */
  @Put("species/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Türleri sırala" })
  async orderSpecies(@CurrentSession() s: S, @Body() { ids }: DictionaryOrderDto): Promise<void> {
    await this.dict.orderSpecies(s.user, ids)
  }

  /** Tür adı / ikonu. */
  @Patch("species/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Türü düzenle" })
  async updateSpecies(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: UpdateSpeciesDto
  ): Promise<void> {
    await this.dict.updateSpecies(s.user, id, body)
  }

  /** Bir türün ırkları. */
  @Get("species/:id/breeds")
  @ApiOperation({ summary: "Irklar (admin)" })
  @ZodResponse({ status: 200, type: AdminBreedListDto })
  breeds(@Param() { id }: DictionaryIdParamDto): Promise<AdminBreedListDto> {
    return this.dict.breeds(id)
  }

  /** Irk ekle. */
  @Post("species/:id/breeds")
  @ApiOperation({ summary: "Irk ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createBreed(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: CreateBreedDto
  ): Promise<DictionaryCreatedDto> {
    return this.dict.createBreed(s.user, id, body)
  }

  /** Irkların sırası ("Melez" hariç). */
  @Put("species/:id/breeds/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Irkları sırala" })
  async orderBreeds(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() { ids }: DictionaryOrderDto
  ): Promise<void> {
    await this.dict.orderBreeds(s.user, id, ids)
  }

  /** Irk adı / boyutu / aktifliği. */
  @Patch("breeds/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Irkı düzenle" })
  async updateBreed(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: UpdateBreedDto
  ): Promise<void> {
    await this.dict.updateBreed(s.user, id, body)
  }

  /** Irkı sil (ilanı yoksa). */
  @Delete("breeds/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Irkı sil" })
  async removeBreed(@CurrentSession() s: S, @Param() { id }: DictionaryIdParamDto): Promise<void> {
    await this.dict.removeBreed(s.user, id)
  }

  // --- Topluluk kategorileri

  /** Topluluk kategorileri. */
  @Get("forum-categories")
  @ApiOperation({ summary: "Topluluk kategorileri (admin)" })
  @ZodResponse({ status: 200, type: AdminForumCategoryListDto })
  forumCategories(): Promise<AdminForumCategoryListDto> {
    return this.dict.forumCategories()
  }

  /** Topluluk kategorisi ekle. */
  @Post("forum-categories")
  @ApiOperation({ summary: "Topluluk kategorisi ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createForumCategory(@CurrentSession() s: S, @Body() body: CreateForumCategoryDto): Promise<DictionaryCreatedDto> {
    return this.dict.createForumCategory(s.user, body)
  }

  /** Topluluk kategorilerinin sırası. */
  @Put("forum-categories/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Topluluk kategorilerini sırala" })
  async orderForumCategories(@CurrentSession() s: S, @Body() { ids }: DictionaryOrderDto): Promise<void> {
    await this.dict.orderForumCategories(s.user, ids)
  }

  /** Topluluk kategorisinin adı / açıklaması. */
  @Patch("forum-categories/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Topluluk kategorisini düzenle" })
  async updateForumCategory(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: UpdateForumCategoryDto
  ): Promise<void> {
    await this.dict.updateForumCategory(s.user, id, body)
  }

  /** Topluluk kategorisini sil (konusu yoksa). */
  @Delete("forum-categories/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Topluluk kategorisini sil" })
  async removeForumCategory(@CurrentSession() s: S, @Param() { id }: DictionaryIdParamDto): Promise<void> {
    await this.dict.removeForumCategory(s.user, id)
  }

  // --- Blog / haber kategorileri

  /** Blog ya da haber kategorileri. */
  @Get("post-categories")
  @ApiOperation({ summary: "Blog / haber kategorileri (admin)" })
  @ZodResponse({ status: 200, type: AdminPostCategoryListDto })
  postCategories(@Query() { type }: PostTypeQueryDto): Promise<AdminPostCategoryListDto> {
    return this.dict.postCategories(type)
  }

  /** Blog / haber kategorisi ekle. */
  @Post("post-categories")
  @ApiOperation({ summary: "Blog / haber kategorisi ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createPostCategory(@CurrentSession() s: S, @Body() body: CreatePostCategoryDto): Promise<DictionaryCreatedDto> {
    return this.dict.createPostCategory(s.user, body)
  }

  /** Blog / haber kategorilerinin sırası (`?type=`). */
  @Put("post-categories/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Blog / haber kategorilerini sırala" })
  async orderPostCategories(
    @CurrentSession() s: S,
    @Query() { type }: PostTypeQueryDto,
    @Body() { ids }: DictionaryOrderDto
  ): Promise<void> {
    await this.dict.orderPostCategories(s.user, type, ids)
  }

  /** Blog / haber kategorisinin adı. */
  @Patch("post-categories/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Blog / haber kategorisini düzenle" })
  async updatePostCategory(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: UpdatePostCategoryDto
  ): Promise<void> {
    await this.dict.updatePostCategory(s.user, id, body)
  }

  /** Blog / haber kategorisini sil (yazısı yoksa). */
  @Delete("post-categories/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Blog / haber kategorisini sil" })
  async removePostCategory(@CurrentSession() s: S, @Param() { id }: DictionaryIdParamDto): Promise<void> {
    await this.dict.removePostCategory(s.user, id)
  }

  // --- İl / ilçe

  /** İller (salt okunur). */
  @Get("cities")
  @ApiOperation({ summary: "İller (admin)" })
  @ZodResponse({ status: 200, type: AdminCityListDto })
  cities(): Promise<AdminCityListDto> {
    return this.dict.cities()
  }

  /** Bir ilin ilçeleri. */
  @Get("cities/:id/districts")
  @ApiOperation({ summary: "İlçeler (admin)" })
  @ZodResponse({ status: 200, type: AdminDistrictListDto })
  districts(@Param() { id }: DictionaryIdParamDto): Promise<AdminDistrictListDto> {
    return this.dict.districts(id)
  }

  /** İlçe ekle. */
  @Post("cities/:id/districts")
  @ApiOperation({ summary: "İlçe ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createDistrict(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() { name }: DistrictDto
  ): Promise<DictionaryCreatedDto> {
    return this.dict.createDistrict(s.user, id, name)
  }

  /** İlçe adını düzelt. */
  @Patch("districts/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "İlçe adını düzelt" })
  async renameDistrict(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() { name }: DistrictDto
  ): Promise<void> {
    await this.dict.renameDistrict(s.user, id, name)
  }

  /** İlçeyi sil (ilanı yoksa). */
  @Delete("districts/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "İlçeyi sil" })
  async removeDistrict(@CurrentSession() s: S, @Param() { id }: DictionaryIdParamDto): Promise<void> {
    await this.dict.removeDistrict(s.user, id)
  }

  // --- Red gerekçeleri

  /** İlan red gerekçeleri (pasifler dahil). */
  @Get("rejection-reasons")
  @ApiOperation({ summary: "Red gerekçeleri (admin)" })
  @ZodResponse({ status: 200, type: AdminRejectionReasonListDto })
  rejectionReasons(): Promise<AdminRejectionReasonListDto> {
    return this.dict.rejectionReasons()
  }

  /** Red gerekçesi ekle. */
  @Post("rejection-reasons")
  @ApiOperation({ summary: "Red gerekçesi ekle" })
  @ZodResponse({ status: 201, type: DictionaryCreatedDto })
  createRejectionReason(@CurrentSession() s: S, @Body() body: CreateRejectionReasonDto): Promise<DictionaryCreatedDto> {
    return this.dict.createRejectionReason(s.user, body)
  }

  /** Red gerekçelerinin sırası. */
  @Put("rejection-reasons/order")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Red gerekçelerini sırala" })
  async orderRejectionReasons(@CurrentSession() s: S, @Body() { ids }: DictionaryOrderDto): Promise<void> {
    await this.dict.orderRejectionReasons(s.user, ids)
  }

  /** Red gerekçesinin metni / aktifliği. */
  @Patch("rejection-reasons/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Red gerekçesini düzenle" })
  async updateRejectionReason(
    @CurrentSession() s: S,
    @Param() { id }: DictionaryIdParamDto,
    @Body() body: UpdateRejectionReasonDto
  ): Promise<void> {
    await this.dict.updateRejectionReason(s.user, id, body)
  }
}
