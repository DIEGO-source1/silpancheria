import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiKitchenComanda, ApiNumber, ApiOrderStatus, ApiPreparationArea } from '../../../../core/api/contracts';
import { OrdersApiService } from '../../../../core/api/orders-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-comandas-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">OPERACIÓN · {{ area === 'Cocina' ? 'PLATOS' : 'BEBIDAS' }}</p><h1 class="op-title">Comandas de {{ area }}</h1><p class="op-lede">Cada comanda muestra el pedido, su mesa o modalidad y el avance propio de esta área.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadComandas()">Actualizar comandas</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión para revisar y avanzar comandas reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando comandas de {{ area }}…</div> }
      @else if (!comandas().length) { <div class="op-empty">No hay comandas abiertas para {{ area }} en este momento.</div> }
      @else {
        <div class="comandas-grid">
          @for (comanda of comandas(); track comanda.order_id) {
            <article class="op-panel comanda-card">
              <div class="comanda-head"><div><p class="comanda-kicker">PEDIDO #{{ comanda.order_id }} · {{ time(comanda.created_at) }}</p><h2>{{ comanda.mode === 'Mesa' ? 'Mesa ' + (comanda.table_number || 'sin número') : 'Para llevar' }}</h2></div><span class="op-chip" [class.is-pending]="comanda.status === 'Pendiente'" [class.is-progress]="comanda.status === 'En preparación'" [class.is-ready]="comanda.status === 'Listo'">{{ comanda.status }}</span></div>
              <div class="comanda-items">@for (item of comanda.items; track item.productId) { <div><span>{{ item.quantity }}</span><strong>{{ item.name }}</strong></div> }</div>
              <div class="comanda-actions">@if (nextStatus(comanda.status); as next) { <button class="op-button" type="button" [disabled]="busyOrder() === comanda.order_id || sessionStore.session()?.source !== 'api'" (click)="advance(comanda, next)">{{ busyOrder() === comanda.order_id ? 'Guardando…' : next === 'En preparación' ? 'Empezar preparación' : 'Marcar como listo' }}</button> } @else { <span class="ready-note">Esta comanda ya está lista para entregar.</span> }</div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './comandas-page.component.scss',
})
export class ComandasPageComponent implements OnInit {
  private readonly api = inject(OrdersApiService);
  private readonly route = inject(ActivatedRoute);
  readonly sessionStore = inject(SessionStore);
  readonly comandas = signal<ApiKitchenComanda[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busyOrder = signal<ApiNumber | null>(null);

  get area(): ApiPreparationArea { return this.route.snapshot.data['area'] as ApiPreparationArea; }

  ngOnInit(): void { this.loadComandas(); }

  loadComandas(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.kitchenOrders().subscribe({
      next: (result) => { this.comandas.set(this.area === 'Cocina' ? result.kitchen : result.bar); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron cargar las comandas.')); },
    });
  }

  nextStatus(status: ApiOrderStatus): ApiOrderStatus | null {
    if (status === 'Pendiente') return 'En preparación';
    if (status === 'En preparación') return 'Listo';
    return null;
  }

  advance(comanda: ApiKitchenComanda, status: ApiOrderStatus): void {
    if (this.busyOrder() || this.sessionStore.session()?.source !== 'api') return;
    this.busyOrder.set(comanda.order_id);
    this.error.set('');
    this.api.updateAreaStatus(comanda.order_id, this.area, status).subscribe({
      next: () => { this.busyOrder.set(null); this.loadComandas(); },
      error: (error: unknown) => { this.busyOrder.set(null); this.error.set(apiErrorMessage(error, 'No se pudo actualizar la comanda.')); },
    });
  }

  time(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
  }
}
