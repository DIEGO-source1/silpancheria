import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiCostDetail, ApiInventoryItem } from '../../../../core/api/contracts';
import { asNumber, formatMoney } from '../../../../core/api/format';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { InventoryApiService } from '../../../../core/api/inventory-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-prices-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · PROVEEDORES</p><h1 class="op-title">Cambio de precio</h1><p class="op-lede">Actualiza el costo de la carne y revisa cómo cambia el costo de las recetas.</p></div><a class="op-button op-button--secondary" routerLink="/app/administracion/margenes">Ver todos los márgenes</a></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para aplicar precios reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Consultando precio y costos actuales…</div> }
      @else {
        <div class="price-grid">
          <section class="op-panel price-card" aria-labelledby="beef-title"><p class="op-eyebrow">ESCENARIO OFICIAL</p><h2 id="beef-title">Carne de res</h2><p class="supplier">{{ beef()?.supplier_name || 'Proveedor registrado' }}</p>
            <div class="price-comparison"><div><span>Precio anterior</span><strong>Bs 48,00</strong><small>por kg</small></div><span class="price-arrow" aria-hidden="true">→</span><div><span>Nuevo precio</span><strong>Bs 56,00</strong><small>por kg</small></div></div>
            <p class="current-price">Costo actual registrado: <strong>{{ beef() ? money(currentKgPrice()) : 'No disponible' }} / kg</strong></p>
            <button class="op-button apply-button" type="button" [disabled]="applying() || applied() || !beef() || sessionStore.session()?.source !== 'api'" (click)="applyPrice()">{{ applying() ? 'Aplicando cambio…' : applied() ? 'Precio de 56 Bs/kg aplicado' : 'Aplicar 56 Bs/kg' }}</button>
          </section>
          <section class="op-panel impact-card" aria-labelledby="impact-title"><p class="op-eyebrow">IMPACTO EN RECETAS</p><h2 id="impact-title">Productos afectados</h2><p>El costo de cada receta se recalcula con el precio vigente de sus insumos.</p>
            @if (affected().length) { <div class="impact-list">@for (cost of affected(); track cost.id) { <div><span>{{ cost.name }}</span><strong>+{{ money(cost.cost_delta) }}</strong></div> }</div> }
            @else { <div class="op-empty">No hay incrementos registrados frente al costo base.</div> }
            <p class="impact-note">El jugo y la soda no usan carne; esta variación no altera sus costos.</p>
          </section>
        </div>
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
  readonly costs = signal<ApiCostDetail[]>([]);
  readonly loading = signal(true);
  readonly applying = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly beef = computed(() => this.inventory().find((item) => item.id === 'INS-01'));
  readonly affected = computed(() => this.costs().filter((cost) => asNumber(cost.cost_delta) > 0));
  readonly applied = computed(() => Math.abs(this.currentKgPrice() - 56) < 0.001);

  ngOnInit(): void { this.loadData(); }

  currentKgPrice(): number { return asNumber(this.beef()?.unit_cost ?? 0) * 1000; }

  loadData(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({ inventory: this.inventoryApi.inventory(), costs: this.adminApi.costs() }).subscribe({
      next: ({ inventory, costs }) => { this.inventory.set(inventory); this.costs.set(costs); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron consultar los precios.')); },
    });
  }

  applyPrice(): void {
    if (this.applying() || this.applied() || this.sessionStore.session()?.source !== 'api') return;
    this.applying.set(true);
    this.error.set('');
    this.success.set('');
    this.adminApi.applyBeefPrice().subscribe({
      next: () => { this.applying.set(false); this.success.set('Precio de carne actualizado a Bs 56,00/kg. Se recalcularon costos y márgenes.'); this.loadData(); },
      error: (error: unknown) => { this.applying.set(false); this.error.set(apiErrorMessage(error, 'No se pudo actualizar el precio de la carne.')); },
    });
  }
}
