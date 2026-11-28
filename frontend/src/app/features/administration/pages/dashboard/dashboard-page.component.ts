import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiDashboardSummary, ApiOfficialScenarioResponse } from '../../../../core/api/contracts';
import { formatAmount, formatMoney } from '../../../../core/api/format';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · EL VALLE</p><h1 class="op-title">Panorama del negocio</h1><p class="op-lede">Ventas de hoy, pedidos activos y alertas en una sola vista.</p></div><button class="op-button op-button--secondary" type="button" (click)="loadDashboard()">Actualizar panel</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para ver la operación real. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando indicadores…</div> }
      @else if (dashboard(); as data) {
        <div class="metric-grid"><div class="op-stat"><span>Ventas de hoy</span><strong>{{ money(data.sales) }}</strong></div><div class="op-stat"><span>Pedidos activos</span><strong>{{ data.activeOrders }}</strong></div><div class="op-stat" [class.has-alerts]="data.stockAlerts"><span>Alertas de inventario</span><strong>{{ data.stockAlerts }}</strong></div></div>
        <div class="dashboard-grid"><section class="op-panel" aria-labelledby="actions-title"><p class="op-eyebrow">SIGUIENTE ACCIÓN</p><h2 id="actions-title">Mantén el servicio en marcha</h2><div class="quick-links"><a routerLink="/app/caja/pedidos"><span>01</span><strong>Revisar pedidos</strong><small>Ventas y avance por área</small></a><a routerLink="/app/administracion/inventario"><span>02</span><strong>Ver inventario</strong><small>Existencias y mínimos</small></a><a routerLink="/app/administracion/margenes"><span>03</span><strong>Analizar márgenes</strong><small>Rentabilidad actual</small></a><a routerLink="/app/administracion/recomendaciones"><span>04</span><strong>Revisar compras</strong><small>Comparación y decisión humana</small></a></div></section>
          <section class="op-panel scenario-panel" aria-labelledby="scenario-title"><p class="op-eyebrow">DEMO DEL DESAFÍO</p><h2 id="scenario-title">Escenario oficial</h2><p>Carga los tres pedidos del caso en una base de demostración. Esta acción restablece el inventario inicial y aplica el precio de carne a Bs 56/kg. Úsala antes de registrar ventas manuales.</p>
            @if (scenario(); as result) { <div class="scenario-result" role="status"><strong>Escenario cargado · {{ result.orders.length }} pedidos</strong><div><span>Carne {{ amount(result.officialStock.beef) }} g</span><span>Naranja {{ amount(result.officialStock.orange) }} g</span><span>Soda {{ amount(result.officialStock.soda) }} unid</span><span>Envases {{ amount(result.officialStock.containers) }} unid</span></div></div> }
            @if (!confirmScenario()) { <button class="op-button op-button--secondary" type="button" [disabled]="sessionStore.session()?.source !== 'api'" (click)="confirmScenario.set(true)">Preparar escenario oficial</button> }
            @else { <div class="confirm-box"><strong>¿Restablecer la base de demostración?</strong><p>Se reiniciarán existencias y se reemplazarán los pedidos de demo anteriores.</p><div><button class="op-button" type="button" [disabled]="runningScenario()" (click)="runScenario()">{{ runningScenario() ? 'Cargando…' : 'Confirmar carga' }}</button><button class="op-button op-button--secondary" type="button" [disabled]="runningScenario()" (click)="confirmScenario.set(false)">Cancelar</button></div></div> }
          </section></div>
      }
    </section>
  `,
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  readonly sessionStore = inject(SessionStore);
  readonly money = formatMoney;
  readonly amount = formatAmount;
  readonly dashboard = signal<ApiDashboardSummary | null>(null);
  readonly scenario = signal<ApiOfficialScenarioResponse | null>(null);
  readonly loading = signal(true);
  readonly runningScenario = signal(false);
  readonly confirmScenario = signal(false);
  readonly error = signal('');

  ngOnInit(): void { this.loadDashboard(); }

  loadDashboard(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    this.api.dashboard().subscribe({
      next: (data) => { this.dashboard.set(data); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el panel.')); },
    });
  }

  runScenario(): void {
    if (this.runningScenario() || !this.confirmScenario() || this.sessionStore.session()?.source !== 'api') return;
    this.runningScenario.set(true);
    this.error.set('');
    this.api.runOfficialScenario().subscribe({
      next: (result) => { this.scenario.set(result); this.runningScenario.set(false); this.confirmScenario.set(false); this.loadDashboard(); },
      error: (error: unknown) => { this.runningScenario.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el escenario oficial.')); },
    });
  }
}
