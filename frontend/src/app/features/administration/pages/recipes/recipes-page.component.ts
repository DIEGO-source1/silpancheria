import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiAdminProduct, ApiInventoryItem, ProductRecipeInput } from '../../../../core/api/contracts';
import { asNumber, formatAmount, formatMoney } from '../../../../core/api/format';
import { InventoryApiService } from '../../../../core/api/inventory-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

interface RecipeRow { ingredientId: string; quantity: number | null }

@Component({
  selector: 'app-recipes-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · MENÚ</p><h1 class="op-title">Menú y recetas</h1><p class="op-lede">Controla el precio de venta y cuánto inventario consume cada unidad antes de venderla.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadData(selectedId())">Actualizar</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para editar el menú. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando menú y recetas…</div> }
      @else {
        <div class="recipe-layout">
          <aside class="op-panel product-list" aria-label="Productos del menú">
            <div class="list-heading"><h2>Productos</h2><button type="button" (click)="beginNew()">+ Nuevo</button></div>
            @for (product of products(); track product.id) { <button class="product-option" type="button" [class.selected]="selectedId() === product.id" (click)="selectProduct(product)"><span><strong>{{ product.name }}</strong><small>{{ product.area }} · {{ product.recipe.length }} insumos</small></span><b>{{ money(product.salePrice) }}</b></button> }
          </aside>
          <div class="editor-stack">
            <section class="op-panel editor-panel" aria-labelledby="product-title">
              <p class="op-eyebrow">{{ selectedId() ? 'PRODUCTO DEL MENÚ' : 'NUEVO PRODUCTO' }}</p><h2 id="product-title">{{ selectedId() ? selectedName() : 'Crear producto' }}</h2>
              @if (!selectedId()) { <div class="fields"><label class="op-label" for="new-product-name">Nombre del producto</label><input id="new-product-name" class="op-input" type="text" maxlength="120" [(ngModel)]="name" placeholder="Ej. Silpancho vegetariano" /><label class="op-label" for="new-product-category">Categoría</label><select id="new-product-category" class="op-input" [(ngModel)]="category"><option value="Platos">Platos · Cocina</option><option value="Bebidas">Bebidas · Barra</option></select></div> }
              @else { <p class="product-context">{{ selectedCategory() }} · {{ selectedArea() }}. Los cambios de receta se aplican a ventas futuras.</p> }
              <div class="price-edit"><div><label class="op-label" for="sale-price">Precio de venta (Bs)</label><input id="sale-price" class="op-input" type="number" min="0.01" step="0.01" [(ngModel)]="salePrice" /></div>@if (selectedId()) { <button class="op-button" type="button" [disabled]="saving()" (click)="savePrice()">Guardar precio</button> }</div>
              <div class="cost-summary"><span>Costo actual de receta <strong>{{ money(recipeCost()) }}</strong></span><span>Margen estimado <strong>{{ margin() }}%</strong></span></div>
            </section>
            <section class="op-panel editor-panel" aria-labelledby="recipe-title"><div class="recipe-heading"><div><p class="op-eyebrow">CONSUMO POR UNIDAD</p><h2 id="recipe-title">Receta</h2></div><button class="add-line" type="button" (click)="addLine()">+ Añadir insumo</button></div><p class="recipe-help">Cada venta descuenta la cantidad de esta receta multiplicada por las unidades vendidas. Los platos para llevar también consumen un envase por unidad.</p>
              <div class="recipe-lines">@for (line of recipeLines(); track $index; let index = $index) { <div class="recipe-line"><div><label class="op-label" [for]="'ingredient-' + index">Insumo</label><select class="op-input" [id]="'ingredient-' + index" [ngModel]="line.ingredientId" (ngModelChange)="updateIngredient(index, $event)"><option value="">Selecciona un insumo</option>@for (item of inventory(); track item.id) { <option [value]="item.id">{{ item.name }} ({{ item.unit }})</option> }</select></div><div><label class="op-label" [for]="'quantity-' + index">Cantidad {{ unitFor(line.ingredientId) }}</label><input class="op-input" [id]="'quantity-' + index" type="number" min="0.001" [step]="unitFor(line.ingredientId) === 'unid' ? 1 : 0.001" [ngModel]="line.quantity" (ngModelChange)="updateQuantity(index, $event)" /></div><button class="remove-line" type="button" [attr.aria-label]="'Quitar insumo ' + (index + 1)" (click)="removeLine(index)">Quitar</button></div> }</div>
              @if (!recipeLines().length) { <div class="op-empty">Añade al menos un insumo para guardar la receta.</div> }
              <button class="op-button save-recipe" type="button" [disabled]="saving()" (click)="selectedId() ? saveRecipe() : createProduct()">{{ saving() ? 'Guardando…' : selectedId() ? 'Guardar receta' : 'Crear producto con receta' }}</button>
            </section>
          </div>
        </div>
      }
    </section>
  `,
  styleUrl: './recipes-page.component.scss',
})
export class RecipesPageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  private readonly inventoryApi = inject(InventoryApiService);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly amount = formatAmount;
  readonly products = signal<ApiAdminProduct[]>([]);
  readonly inventory = signal<ApiInventoryItem[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly recipeLines = signal<RecipeRow[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  name = '';
  category: 'Platos' | 'Bebidas' = 'Platos';
  salePrice: number | null = null;

  ngOnInit(): void { this.loadData(); }

  loadData(id?: string | null): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({ products: this.api.products(), inventory: this.inventoryApi.inventory() }).subscribe({
      next: ({ products, inventory }) => {
        this.products.set(products);
        this.inventory.set(inventory);
        const selected = id === null ? undefined : products.find((product) => product.id === (id ?? this.selectedId())) ?? products[0];
        if (selected) this.selectProduct(selected); else this.beginNew();
        this.loading.set(false);
      },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el menú.')); },
    });
  }

  selectProduct(product: ApiAdminProduct): void {
    this.selectedId.set(product.id);
    this.name = product.name;
    this.category = product.category;
    this.salePrice = product.salePrice;
    this.recipeLines.set(product.recipe.map((line) => ({ ingredientId: line.ingredientId, quantity: line.quantity })));
    this.error.set('');
  }

  beginNew(): void {
    this.selectedId.set(null);
    this.name = '';
    this.category = 'Platos';
    this.salePrice = null;
    this.recipeLines.set([{ ingredientId: '', quantity: null }]);
    this.error.set('');
  }

  selectedName(): string { return this.products().find((product) => product.id === this.selectedId())?.name ?? ''; }
  selectedCategory(): string { return this.products().find((product) => product.id === this.selectedId())?.category ?? ''; }
  selectedArea(): string { return this.products().find((product) => product.id === this.selectedId())?.area ?? ''; }
  unitFor(id: string): string { return this.inventory().find((item) => item.id === id)?.unit ?? 'en unidad indicada'; }
  addLine(): void { this.recipeLines.update((lines) => [...lines, { ingredientId: '', quantity: null }]); }
  removeLine(index: number): void { this.recipeLines.update((lines) => lines.filter((_, position) => position !== index)); }
  updateIngredient(index: number, ingredientId: string): void { this.recipeLines.update((lines) => lines.map((line, position) => position === index ? { ...line, ingredientId } : line)); }
  updateQuantity(index: number, quantity: number | null): void { this.recipeLines.update((lines) => lines.map((line, position) => position === index ? { ...line, quantity } : line)); }
  recipeCost(): number { return this.recipeLines().reduce((sum, line) => sum + (this.inventory().find((item) => item.id === line.ingredientId) ? asNumber(this.inventory().find((item) => item.id === line.ingredientId)!.unit_cost) * Number(line.quantity || 0) : 0), 0); }
  margin(): string { const price = Number(this.salePrice); return Number.isFinite(price) && price > 0 ? ((price - this.recipeCost()) / price * 100).toFixed(1) : '—'; }

  private validPrice(): number | null {
    const price = Number(this.salePrice);
    return Number.isFinite(price) && price > 0 && Math.abs(price * 100 - Math.round(price * 100)) < 1e-6 ? price : null;
  }

  private validRecipe(): ProductRecipeInput[] | null {
    const lines = this.recipeLines();
    if (!lines.length || lines.length > 30) return null;
    const used = new Set<string>();
    const recipe: ProductRecipeInput[] = [];
    for (const line of lines) {
      const ingredient = this.inventory().find((item) => item.id === line.ingredientId);
      const quantity = Number(line.quantity);
      if (!ingredient || used.has(ingredient.id) || !Number.isFinite(quantity) || quantity <= 0 || Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-6 || (ingredient.unit === 'unid' && !Number.isInteger(quantity))) return null;
      used.add(ingredient.id);
      recipe.push({ ingredientId: ingredient.id, quantity });
    }
    return recipe;
  }

  createProduct(): void {
    const salePrice = this.validPrice();
    const recipe = this.validRecipe();
    if (!this.name.trim() || salePrice === null || !recipe) { this.error.set('Indica nombre, precio válido y una receta con insumos únicos y cantidades correctas.'); return; }
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.createProduct({ name: this.name.trim(), category: this.category, salePrice, recipe }).subscribe({
      next: ({ product }) => { this.saving.set(false); this.success.set('Producto y receta guardados. Ya están disponibles para nuevas ventas.'); this.loadData(product.id); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo crear el producto.')); },
    });
  }

  savePrice(): void {
    const id = this.selectedId();
    const salePrice = this.validPrice();
    if (!id || salePrice === null) { this.error.set('Indica un precio de venta mayor a cero con hasta dos decimales.'); return; }
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.updateProductPrice(id, salePrice).subscribe({
      next: () => { this.saving.set(false); this.success.set('Precio de venta actualizado para nuevas ventas.'); this.loadData(id); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo guardar el precio.')); },
    });
  }

  saveRecipe(): void {
    const id = this.selectedId();
    const recipe = this.validRecipe();
    if (!id || !recipe) { this.error.set('La receta requiere insumos únicos y cantidades válidas.'); return; }
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.updateProductRecipe(id, recipe).subscribe({
      next: () => { this.saving.set(false); this.success.set('Receta guardada. Los próximos pedidos descontarán estas cantidades.'); this.loadData(id); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo guardar la receta.')); },
    });
  }
}
