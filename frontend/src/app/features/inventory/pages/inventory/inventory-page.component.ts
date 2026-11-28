import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiInventoryItem, ApiStockAlert } from '../../../../core/api/contracts';
import { asNumber, formatAmount } from '../../../../core/api/format';
import { InventoryApiService } from '../../../../core/api/inventory-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-inventory-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">CONTROL DE EXISTENCIAS</p><h1 class="op-title">Inventario y alertas</h1><p class="op-lede">Existencias actuales, unidad de medida y mínimo definido para cada insumo.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadInventory()">Actualizar inventario</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión para consultar existencias reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando inventario…</div> }
      @else {
        <div class="summary-row"><div class="op-stat"><span>Insumos registrados</span><strong>{{ items().length }}</strong></div><div class="op-stat" [class.has-alerts]="alerts().length"><span>En mínimo o por debajo</span><strong>{{ alerts().length }}</strong></div></div>
        @if (alerts().length) { <section class="alerts-panel" aria-labelledby="alerts-title"><div><p class="op-eyebrow">REQUIEREN ATENCIÓN</p><h2 id="alerts-title">Alertas de stock</h2></div><div class="alert-list">@for (item of alerts(); track item.id) { <span>{{ item.name }} <strong>{{ amount(item.stock) }} {{ item.unit }}</strong> / mínimo {{ amount(item.minimum_stock) }} {{ item.unit }}</span> }</div></section> }
        <section class="op-panel" aria-labelledby="inventory-title"><h2 id="inventory-title" class="op-panel-title">Todos los insumos</h2>
          @if (!items().length) { <div class="op-empty">No hay insumos cargados.</div> }
          @else { <div class="op-table-wrap"><table class="op-table"><thead><tr><th>Insumo</th><th>Existencia</th><th>Mínimo</th><th>Estado</th>@if (isAdmin()) { <th>Ajuste</th> }</tr></thead><tbody>@for (item of items(); track item.id) { <tr [class.low-row]="isLow(item)"><td><strong>{{ item.name }}</strong><small>{{ item.id }}</small></td><td>{{ amount(item.stock) }} {{ item.unit }}</td><td>{{ amount(item.minimum_stock) }} {{ item.unit }}</td><td><span class="op-chip" [class.is-alert]="isLow(item)" [class.is-pending]="isAtMinimum(item)">{{ isLow(item) ? 'Bajo mínimo' : isAtMinimum(item) ? 'En mínimo' : 'Suficiente' }}</span></td>@if (isAdmin()) { <td>
                @if (editingId() === item.id) { <form class="adjust-form" (ngSubmit)="saveAdjustment(item)"><label [for]="'stock-' + item.id">Nueva existencia ({{ item.unit }})</label><div><input class="op-input" [id]="'stock-' + item.id" name="newStock" type="number" min="0" [step]="item.unit === 'unid' ? 1 : 0.001" [(ngModel)]="newStock" required /><button class="op-button" type="submit" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar' }}</button><button class="cancel-button" type="button" [disabled]="saving()" (click)="cancelAdjustment()">Cancelar</button></div></form> }
                @else { <button class="edit-button" type="button" (click)="startAdjustment(item)">Editar stock</button> }
              </td> }</tr> }</tbody></table></div> }
        </section>
      }
    </section>
  `,
  styleUrl: './inventory-page.component.scss',
})
export class InventoryPageComponent implements OnInit {
  private readonly api = inject(InventoryApiService);
  readonly sessionStore = inject(SessionStore);
  readonly amount = formatAmount;
  readonly items = signal<ApiInventoryItem[]>([]);
  readonly alerts = signal<ApiStockAlert[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  newStock: number | null = null;

  ngOnInit(): void { this.loadInventory(); }

  loadInventory(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({ items: this.api.inventory(), alerts: this.api.alerts() }).subscribe({
      next: ({ items, alerts }) => { this.items.set(items); this.alerts.set(alerts); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el inventario.')); },
    });
  }

  isLow(item: ApiInventoryItem): boolean { return asNumber(item.stock) < asNumber(item.minimum_stock); }
  isAtMinimum(item: ApiInventoryItem): boolean { return asNumber(item.stock) === asNumber(item.minimum_stock); }

  isAdmin(): boolean { return this.sessionStore.session()?.role === 'administrador'; }

  startAdjustment(item: ApiInventoryItem): void {
    if (!this.isAdmin()) return;
    this.editingId.set(item.id);
    this.newStock = asNumber(item.stock);
    this.error.set('');
    this.success.set('');
  }

  cancelAdjustment(): void { this.editingId.set(null); this.newStock = null; }

  saveAdjustment(item: ApiInventoryItem): void {
    const stock = Number(this.newStock);
    if (!Number.isFinite(stock) || stock < 0 || (item.unit === 'unid' && !Number.isInteger(stock)) || Math.round(stock * 1000) !== stock * 1000) {
      this.error.set('Indica una existencia válida; las unidades son enteras y las demás cantidades admiten hasta tres decimales.');
      return;
    }
    if (stock === asNumber(item.stock)) { this.error.set('La nueva existencia debe ser distinta de la actual.'); return; }
    if (!this.isAdmin() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.api.adjustStock(item.id, stock).subscribe({
      next: ({ difference }) => {
        this.saving.set(false);
        this.cancelAdjustment();
        this.success.set(`${item.name}: ajuste ${difference > 0 ? '+' : ''}${this.amount(difference)} ${item.unit} registrado.`);
        this.loadInventory();
      },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo guardar el ajuste.')); },
    });
  }
}
