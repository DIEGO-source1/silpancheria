import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiInventoryItem, ApiMeasurementUnit, ApiPriceHistoryRecord } from '../../../../core/api/contracts';
import { asNumber, formatMoney } from '../../../../core/api/format';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { InventoryApiService } from '../../../../core/api/inventory-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-prices-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · PROVEEDORES</p><h1 class="op-title">Proveedores y precios</h1><p class="op-lede">Edita el precio de cualquier insumo y consulta el historial de cambios.</p></div><a class="op-button op-button--secondary" routerLink="/app/administracion/margenes">Ver todos los márgenes</a></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para aplicar precios reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Consultando precio y costos actuales…</div> }
      @else {
        <div class="management-grid">
          <section class="op-panel editor-card" aria-labelledby="edit-price-title"><p class="op-eyebrow">ACTUALIZACIÓN MANUAL</p><h2 id="edit-price-title">Nuevo costo de un insumo</h2><p class="editor-intro">Elige cualquier insumo. Los cambios se guardan en inventario e historial y recalculan los márgenes.</p>
            <form (ngSubmit)="saveIngredientPrice()"><label class="op-label" for="ingredient-price-id">Insumo</label><select id="ingredient-price-id" name="ingredientId" class="op-input" [ngModel]="ingredientId()" (ngModelChange)="selectIngredient($event)" required><option value="">Selecciona un insumo</option>@for (item of inventory(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }</select>
              @if (selectedIngredient(); as item) { <p class="selected-info">{{ item.supplier_name || 'Proveedor registrado' }} · Actual: <strong>{{ money(displayUnitPrice(item)) }}/{{ priceUnit(item.unit) }}</strong></p> }
              <label class="op-label" for="ingredient-new-price">Nuevo precio (Bs/{{ selectedIngredient() ? priceUnit(selectedIngredient()!.unit) : 'unidad' }})</label><input id="ingredient-new-price" name="newPrice" class="op-input" type="number" min="0.01" step="0.01" [(ngModel)]="newPrice" required />
              <label class="op-label" for="ingredient-price-note">Motivo o referencia</label><input id="ingredient-price-note" name="priceNote" class="op-input" type="text" maxlength="200" [(ngModel)]="priceNote" placeholder="Ej. Cotización del proveedor" />
              <button class="op-button save-price" type="submit" [disabled]="savingPrice() || !selectedIngredient() || sessionStore.session()?.source !== 'api'">{{ savingPrice() ? 'Guardando…' : 'Guardar nuevo precio' }}</button>
            </form>
          </section>
          <section class="op-panel catalog-card" aria-labelledby="all-prices-title"><p class="op-eyebrow">CATÁLOGO DE INSUMOS</p><h2 id="all-prices-title">Precios actuales</h2><div class="op-table-wrap"><table class="op-table"><thead><tr><th>Insumo y proveedor</th><th>Precio</th><th></th></tr></thead><tbody>@for (item of inventory(); track item.id) { <tr><td><strong>{{ item.name }}</strong><small>{{ item.supplier_name || 'Sin proveedor' }}</small></td><td>{{ money(displayUnitPrice(item)) }}/{{ priceUnit(item.unit) }}</td><td><button class="edit-link" type="button" (click)="selectIngredient(item.id)">Editar</button></td></tr> }</tbody></table></div></section>
        </div>
        <section class="op-panel history-card" aria-labelledby="price-history-title"><div class="history-head"><div><p class="op-eyebrow">REGISTRO PERSISTENTE</p><h2 id="price-history-title">Historial de cambios</h2></div><span>{{ priceHistory().length }} registros recientes</span></div>
          @if (!priceHistory().length) { <div class="op-empty">Todavía no hay cambios de precio registrados.</div> }
          @else { <div class="op-table-wrap"><table class="op-table"><thead><tr><th>Fecha</th><th>Insumo</th><th>Proveedor</th><th>Precio registrado</th><th>Nota</th></tr></thead><tbody>@for (record of priceHistory(); track record.id) { <tr><td>{{ displayDate(record.created_at) }}</td><td>{{ record.ingredient_name }}</td><td>{{ record.supplier_name || '—' }}</td><td>{{ money(displayHistoryPrice(record)) }}/{{ priceUnit(record.unit) }}</td><td>{{ record.note || '—' }}</td></tr> }</tbody></table></div> }
        </section>
      }
    </section>
  `,
  styleUrl: './prices-page.component.scss',
})
export class PricesPageComponent implements OnInit {
  private readonly adminApi = inject(AdministrationApiService);
  private readonly inventoryApi = inject(InventoryApiService);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly inventory = signal<ApiInventoryItem[]>([]);
  readonly priceHistory = signal<ApiPriceHistoryRecord[]>([]);
  readonly loading = signal(true);
  readonly savingPrice = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly ingredientId = signal('');
  readonly selectedIngredient = computed(() => this.inventory().find((item) => item.id === this.ingredientId()));
  newPrice: number | null = null;
  priceNote = '';

  ngOnInit(): void { this.loadData(); }

  priceUnit(unit: ApiMeasurementUnit): string { return unit === 'g' ? 'kg' : unit === 'ml' ? 'L' : 'unid'; }

  private factor(unit: ApiMeasurementUnit): number { return unit === 'unid' ? 1 : 1000; }

  displayUnitPrice(item: ApiInventoryItem): number { return asNumber(item.unit_cost) * this.factor(item.unit); }

  displayHistoryPrice(item: ApiPriceHistoryRecord): number { return asNumber(item.unit_cost) * this.factor(item.unit); }

  displayDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' });
  }

  selectIngredient(id: string): void {
    this.ingredientId.set(id);
    const item = this.inventory().find((entry) => entry.id === id);
    this.newPrice = item ? this.displayUnitPrice(item) : null;
    this.priceNote = '';
  }

  loadData(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({ inventory: this.inventoryApi.inventory(), history: this.adminApi.priceHistory() }).subscribe({
      next: ({ inventory, history }) => { this.inventory.set(inventory); this.priceHistory.set(history); this.loading.set(false); if (this.ingredientId()) this.selectIngredient(this.ingredientId()); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron consultar los precios.')); },
    });
  }

  saveIngredientPrice(): void {
    const item = this.selectedIngredient();
    const price = Number(this.newPrice);
    if (!item || !Number.isFinite(price) || price <= 0) { this.error.set('Selecciona un insumo y un precio mayor a cero.'); return; }
    const normalized = Number((price / this.factor(item.unit)).toFixed(6));
    if (normalized <= 0) { this.error.set('El precio indicado es demasiado pequeño para esta unidad.'); return; }
    if (this.savingPrice() || this.sessionStore.session()?.source !== 'api') return;
    this.savingPrice.set(true);
    this.error.set('');
    this.success.set('');
    this.adminApi.updateIngredientPrice({ ingredientId: item.id, unitCost: normalized, note: this.priceNote.trim() || 'Actualización de proveedor' }).subscribe({
      next: () => { this.savingPrice.set(false); this.success.set(`Precio de ${item.name} guardado. Costos y márgenes actualizados.`); this.loadData(); },
      error: (error: unknown) => { this.savingPrice.set(false); this.error.set(apiErrorMessage(error, 'No se pudo guardar el nuevo precio.')); },
    });
  }
}
