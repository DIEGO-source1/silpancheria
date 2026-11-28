import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiOrderMode, ApiProduct, CreateOrderResponse } from '../../../../core/api/contracts';
import { asNumber, formatMoney } from '../../../../core/api/format';
import { OrdersApiService } from '../../../../core/api/orders-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

interface CartLine {
  product: ApiProduct;
  quantity: number;
  subtotal: number;
}

interface Confirmation {
  result: CreateOrderResponse;
  lines: CartLine[];
  tableNumber: string;
  containers: number;
}

@Component({
  selector: 'app-new-sale-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header">
        <div><p class="op-eyebrow">CAJA · NUEVA VENTA</p><h1 class="op-title">Toma de pedido</h1><p class="op-lede">Elige el menú oficial, confirma la modalidad y revisa el total antes de registrar la venta.</p></div>
      </header>

      @if (confirmation(); as receipt) {
        <div class="receipt op-panel" role="status">
          <div class="receipt-head"><span class="receipt-check">✓</span><div><p class="op-eyebrow">PEDIDO REGISTRADO</p><h2>Pedido #{{ receipt.result.order.id }}</h2><p>Las existencias se actualizaron según las recetas de los productos.</p></div></div>
          <div class="receipt-meta"><span><strong>Modalidad</strong>{{ receipt.result.order.mode }}{{ receipt.result.order.mode === 'Mesa' ? ' · Mesa ' + receipt.tableNumber : '' }}</span><span><strong>Estado</strong>{{ receipt.result.order.status }}</span></div>
          <div class="receipt-lines">@for (line of receipt.lines; track line.product.id) { <div><span>{{ line.quantity }} × {{ line.product.name }}</span><strong>{{ money(line.subtotal) }}</strong></div> }</div>
          @if (receipt.containers) { <p class="packaging-note">{{ receipt.containers }} envase{{ receipt.containers === 1 ? '' : 's' }} para {{ receipt.containers }} plato{{ receipt.containers === 1 ? '' : 's' }} para llevar.</p> }
          <div class="receipt-total"><span>Total confirmado</span><strong>{{ money(receipt.result.order.total) }}</strong></div>
          <div class="receipt-actions"><button class="op-button" type="button" (click)="newOrder()">Registrar otra venta</button><a class="op-button op-button--secondary" routerLink="/app/caja/pedidos">Ver pedidos</a></div>
        </div>
      } @else {
        @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
        @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Estás explorando la navegación. <a routerLink="/acceso">Inicia sesión</a> para registrar una venta real.</p> }
        <div class="sale-layout">
          <div>
            <section class="op-panel mode-panel" aria-labelledby="mode-title">
              <h2 id="mode-title" class="op-panel-title">¿Cómo se entrega?</h2>
              <div class="mode-options">
                <label [class.is-selected]="mode() === 'Mesa'"><input type="radio" name="mode" [checked]="mode() === 'Mesa'" (change)="setMode('Mesa')" /><span><strong>Mesa</strong><small>Consumo en el local</small></span></label>
                <label [class.is-selected]="mode() === 'Para llevar'"><input type="radio" name="mode" [checked]="mode() === 'Para llevar'" (change)="setMode('Para llevar')" /><span><strong>Para llevar</strong><small>Un envase por plato</small></span></label>
              </div>
              @if (mode() === 'Mesa') { <div class="table-field"><label class="op-label" for="table-number">Número de mesa</label><input id="table-number" class="op-input" type="text" inputmode="numeric" maxlength="12" [(ngModel)]="tableNumber" placeholder="Ej. 3" /></div> }
            </section>
            <section class="op-panel menu-panel" aria-labelledby="menu-title">
              <div class="panel-heading"><h2 id="menu-title" class="op-panel-title">Menú oficial</h2><span>{{ products().length }} productos</span></div>
              @if (loading()) { <div class="op-empty">Cargando el menú…</div> }
              @else if (!products().length) { <div class="op-empty">No hay productos disponibles por el momento.</div> }
              @else {
                @for (category of categories; track category) {
                  <h3 class="category-title">{{ category }}</h3>
                  @for (product of products(); track product.id) {
                    @if (product.category === category) {
                      <div class="product-row"><div class="product-info"><strong>{{ product.name }}</strong><small>{{ product.area }} · {{ money(product.price) }}</small></div><div class="stepper"><button type="button" [attr.aria-label]="'Quitar ' + product.name" [disabled]="quantity(product.id) === 0" (click)="changeQuantity(product.id, -1)">−</button><span>{{ quantity(product.id) }}</span><button type="button" [attr.aria-label]="'Añadir ' + product.name" (click)="changeQuantity(product.id, 1)">+</button></div></div>
                    }
                  }
                }
              }
            </section>
          </div>
          <aside class="op-panel summary" aria-label="Resumen de la venta">
            <p class="op-eyebrow">RESUMEN DEL PEDIDO</p><h2 class="op-panel-title">Antes de confirmar</h2>
            @if (cartLines().length) { <div class="summary-lines">@for (line of cartLines(); track line.product.id) { <div><span>{{ line.quantity }} × {{ line.product.name }}</span><strong>{{ money(line.subtotal) }}</strong></div> }</div> }
            @else { <p class="empty-cart">Selecciona productos para preparar el pedido.</p> }
            <div class="summary-detail"><span>Modalidad</span><strong>{{ mode() }}{{ mode() === 'Mesa' && tableNumber.trim() ? ' · Mesa ' + tableNumber.trim() : '' }}</strong></div>
            @if (mode() === 'Para llevar') { <div class="summary-detail"><span>Envases necesarios</span><strong>{{ containerCount() }} · uno por plato</strong></div> }
            <div class="summary-total"><span>Total estimado</span><strong>{{ money(total()) }}</strong></div>
            <p class="summary-caption">El total definitivo se muestra al registrar la venta.</p>
            <button class="op-button confirm-button" type="button" [disabled]="submitting() || !cartLines().length || sessionStore.session()?.source !== 'api'" (click)="confirmOrder()">{{ submitting() ? 'Registrando…' : 'Confirmar pedido' }}</button>
          </aside>
        </div>
      }
    </section>
  `,
  styleUrl: './new-sale-page.component.scss',
})
export class NewSalePageComponent implements OnInit {
  private readonly api = inject(OrdersApiService);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly categories = ['Platos', 'Bebidas'] as const;
  readonly products = signal<ApiProduct[]>([]);
  readonly quantities = signal<Record<string, number>>({});
  readonly mode = signal<ApiOrderMode>('Mesa');
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly confirmation = signal<Confirmation | null>(null);
  readonly cartLines = computed<CartLine[]>(() => this.products().filter((product) => this.quantity(product.id) > 0).map((product) => ({ product, quantity: this.quantity(product.id), subtotal: this.quantity(product.id) * asNumber(product.price) })));
  readonly total = computed(() => this.cartLines().reduce((sum, line) => sum + line.subtotal, 0));
  readonly containerCount = computed(() => this.mode() === 'Para llevar' ? this.cartLines().filter((line) => line.product.category === 'Platos').reduce((sum, line) => sum + line.quantity, 0) : 0);
  tableNumber = '';

  ngOnInit(): void { this.loadProducts(); }

  loadProducts(): void {
    this.loading.set(true);
    this.api.products().subscribe({
      next: (products) => { this.products.set(products); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el menú.')); },
    });
  }

  quantity(id: string): number { return this.quantities()[id] ?? 0; }

  changeQuantity(id: string, delta: number): void {
    this.quantities.update((current) => ({ ...current, [id]: Math.max(0, Math.min(99, (current[id] ?? 0) + delta)) }));
  }

  setMode(mode: ApiOrderMode): void { this.mode.set(mode); }

  confirmOrder(): void {
    if (this.submitting() || !this.cartLines().length || this.sessionStore.session()?.source !== 'api') return;
    if (this.mode() === 'Mesa' && !this.tableNumber.trim()) { this.error.set('Indica el número de mesa antes de confirmar.'); return; }
    this.error.set('');
    this.submitting.set(true);
    const lines = this.cartLines();
    const tableNumber = this.tableNumber.trim();
    const containers = this.containerCount();
    this.api.createOrder({ mode: this.mode(), tableNumber: this.mode() === 'Mesa' ? tableNumber : undefined, items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })) }).subscribe({
      next: (result) => { this.confirmation.set({ result, lines, tableNumber, containers }); this.submitting.set(false); this.quantities.set({}); },
      error: (error: unknown) => { this.submitting.set(false); this.error.set(apiErrorMessage(error, 'No se pudo registrar el pedido.')); },
    });
  }

  newOrder(): void {
    this.confirmation.set(null);
    this.tableNumber = '';
    this.mode.set('Mesa');
    this.error.set('');
    this.loadProducts();
  }
}
