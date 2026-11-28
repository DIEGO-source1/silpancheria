import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiOrder, ApiOrderStatus } from '../../../../core/api/contracts';
import { formatMoney } from '../../../../core/api/format';
import { OrdersApiService } from '../../../../core/api/orders-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">{{ title === 'Ventas' ? 'ADMINISTRACIÓN · VENTAS' : 'CAJA · SEGUIMIENTO' }}</p><h1 class="op-title">{{ title }}</h1><p class="op-lede">Revisa productos, modalidad, total y avance de Cocina y Barra en cada pedido.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadOrders()">Actualizar pedidos</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión con una cuenta del equipo para consultar pedidos reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando pedidos…</div> }
      @else if (!orders().length) { <div class="op-empty">Todavía no hay pedidos registrados.</div> }
      @else {
        <div class="orders-list">
          @for (order of orders(); track order.id) {
            <article class="op-panel order-card">
              <div class="order-head"><div><p class="order-kicker">PEDIDO #{{ order.id }} · {{ dateTime(order.created_at) }}</p><h2>{{ order.mode === 'Mesa' ? 'Mesa ' + (order.table_number || 'sin número') : 'Para llevar' }}</h2></div><span class="op-chip" [class.is-pending]="order.status === 'Pendiente'" [class.is-progress]="order.status === 'En preparación'" [class.is-ready]="order.status === 'Listo'">{{ order.status }}</span></div>
              <div class="order-body"><div class="order-items">@for (item of order.items ?? []; track item.productId) { <p><strong>{{ item.quantity }} ×</strong> {{ item.name }}</p> }</div><div class="order-total"><span>Total</span><strong>{{ money(order.total) }}</strong></div></div>
              @if (order.area_status?.length) { <div class="area-progress"><span>Comandas</span>@for (area of order.area_status; track area.area) { <span class="op-chip" [class.is-pending]="area.status === 'Pendiente'" [class.is-progress]="area.status === 'En preparación'" [class.is-ready]="area.status === 'Listo'">{{ area.area }} · {{ area.status }}</span> }</div> }
            </article>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './orders-page.component.scss',
})
export class OrdersPageComponent implements OnInit {
  private readonly api = inject(OrdersApiService);
  private readonly route = inject(ActivatedRoute);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly orders = signal<ApiOrder[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  get title(): string { return this.route.snapshot.data['title'] === 'Ventas' ? 'Ventas' : 'Pedidos'; }

  ngOnInit(): void { this.loadOrders(); }

  loadOrders(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.orders().subscribe({
      next: (orders) => { this.orders.set(orders); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron cargar los pedidos.')); },
    });
  }

  dateTime(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' });
  }
}
