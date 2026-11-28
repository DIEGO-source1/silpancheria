import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiCostDetail, ApiNumber } from '../../../../core/api/contracts';
import { asNumber, formatMoney } from '../../../../core/api/format';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-margins-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · RENTABILIDAD</p><h1 class="op-title">Costos y márgenes</h1><p class="op-lede">El costo de cada plato se calcula desde su receta y el precio vigente de sus insumos.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadCosts()">Actualizar costos</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para ver los costos actuales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (loading()) { <div class="op-empty">Calculando márgenes…</div> }
      @else if (!costs().length) { <div class="op-empty">No hay costos disponibles todavía.</div> }
      @else {
        <div class="margin-summary"><div class="op-stat"><span>Productos con mayor costo</span><strong>{{ affectedCount() }}</strong></div><div class="op-stat"><span>Productos sin variación</span><strong>{{ unchangedCount() }}</strong></div></div>
        @if (affectedCount()) { <p class="op-info">La variación positiva del costo reduce el margen de los productos afectados. Jugo y soda conservan sus cifras si no cambió ninguno de sus insumos.</p> }
        @else { <p class="op-info">Aún no hay un aumento de costo frente a la receta base. <a routerLink="/app/administracion/precios">Revisa el cambio de precio de carne</a>.</p> }
        <section class="op-panel" aria-labelledby="cost-table-title"><div class="table-head"><h2 id="cost-table-title" class="op-panel-title">Detalle por producto</h2><span>Datos actualizados del negocio</span></div><div class="op-table-wrap"><table class="op-table"><thead><tr><th>Producto</th><th>Precio de venta</th><th>Costo actual</th><th>Variación del costo</th><th>Margen actual</th></tr></thead><tbody>@for (cost of costs(); track cost.id) { <tr [class.affected-row]="isAffected(cost)"><td><strong>{{ cost.name }}</strong><small>{{ cost.id }}</small></td><td>{{ money(cost.sale_price) }}</td><td>{{ money(cost.current_cost) }}</td><td><span class="delta" [class.is-higher]="isAffected(cost)">{{ variation(cost.cost_delta) }}</span></td><td><span class="margin-value" [class.is-lower]="isAffected(cost)">{{ percent(cost.margin_pct) }}</span></td></tr> }</tbody></table></div></section>
      }
    </section>
  `,
  styleUrl: './margins-page.component.scss',
})
export class MarginsPageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly costs = signal<ApiCostDetail[]>([]);
  readonly affectedCount = computed(() => this.costs().filter((cost) => this.isAffected(cost)).length);
  readonly unchangedCount = computed(() => this.costs().filter((cost) => asNumber(cost.cost_delta) === 0).length);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void { this.loadCosts(); }

  loadCosts(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.costs().subscribe({
      next: (costs) => { this.costs.set(costs); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron cargar los costos.')); },
    });
  }

  isAffected(cost: ApiCostDetail): boolean { return asNumber(cost.cost_delta) > 0; }

  variation(value: ApiNumber): string {
    const number = asNumber(value);
    return number === 0 ? 'Sin cambio' : `${number > 0 ? '+' : ''}${formatMoney(number)}`;
  }

  percent(value: ApiNumber): string { return `${asNumber(value).toFixed(1).replace('.', ',')} %`; }
}
