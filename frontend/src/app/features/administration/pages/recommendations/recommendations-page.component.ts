import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiNumber, ApiPriceSuggestion, ApiPurchaseSuggestion, ApiRecommendationHistoryItem, ApiRecommendationsResponse, ApiTraditionalRecommendation, ApiWaitingOrder, ReviewRecommendationRequest } from '../../../../core/api/contracts';
import { formatAmount, formatMoney } from '../../../../core/api/format';
import { SessionStore } from '../../../../core/auth/session.store';

interface RecommendationView {
  id: ApiNumber;
  status: 'Pendiente' | 'Aprobada' | 'Descartada';
  createdAt: string;
  suggestions: ApiPurchaseSuggestion[];
  traditional: ApiTraditionalRecommendation[];
  priceSuggestions: ApiPriceSuggestion[];
  waitingOrders: ApiWaitingOrder[];
  source?: 'local';
  ai: string;
  comparison?: ApiRecommendationsResponse['comparison'];
}

@Component({
  selector: 'app-recommendations-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · DECISIONES DE COMPRA</p><h1 class="op-title">Recomendaciones</h1><p class="op-lede">Compara la regla de reposición tradicional con la sugerencia generada a partir del inventario, ventas y precios.</p></div><button class="op-button" type="button" [disabled]="generating() || sessionStore.session()?.source !== 'api'" (click)="generate()">{{ generating() ? 'Generando…' : 'Generar nueva recomendación' }}</button></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para revisar recomendaciones del negocio. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Consultando recomendaciones previas…</div> }
      @else if (current(); as recommendation) {
        <div class="recommendation-layout">
          <div>
            <section class="op-panel ai-panel" aria-labelledby="ai-title"><div class="panel-head"><div><p class="op-eyebrow">ANÁLISIS DEL NEGOCIO</p><h2 id="ai-title">Sugerencia generada</h2></div><span class="op-chip" [class.is-pending]="recommendation.status === 'Pendiente'" [class.is-ready]="recommendation.status === 'Aprobada'" [class.is-alert]="recommendation.status === 'Descartada'">{{ recommendation.status }}</span></div><p class="generated-at">Generada {{ dateTime(recommendation.createdAt) }} · Revisión #{{ recommendation.id }} @if (recommendation.source === 'local') { · Análisis local de datos }</p><p class="ai-text">{{ recommendation.ai }}</p><p class="human-note">Las compras sugeridas requieren gestión manual. Los precios propuestos se aplican al aprobar.</p></section>
            @if (recommendation.waitingOrders.length) { <section class="op-panel waiting-panel" aria-labelledby="waiting-title"><p class="op-eyebrow">OPERACIÓN</p><h2 id="waiting-title">Pedidos en espera</h2><div class="waiting-list">@for (order of recommendation.waitingOrders.slice(0, 5); track order.id) { <div><strong>#{{ order.id }} · {{ order.mode === 'Mesa' ? 'Mesa ' + order.tableNumber : 'Para llevar' }}</strong><span [class.is-late]="order.minutesWaiting >= 60">{{ order.minutesWaiting }} min · {{ order.status }}</span></div> }</div></section> }
            <section class="op-panel comparison-panel" aria-labelledby="comparison-title"><p class="op-eyebrow">COMPARACIÓN</p><h2 id="comparison-title">Regla tradicional frente a sugerencia</h2><p class="comparison-copy">{{ recommendation.comparison?.traditionalRule || 'La regla tradicional repone solo la diferencia entre el stock actual y el mínimo.' }}</p>
              @if (recommendation.comparison; as comparison) { <div class="official-example"><span>Con el stock al generar esta recomendación, la regla tradicional requeriría</span><strong>{{ amount(comparison.example.beef) }} g de carne</strong><strong>{{ amount(comparison.example.orange) }} g de naranja</strong></div> }
              <div class="op-table-wrap"><table class="op-table"><thead><tr><th>Insumo</th><th>Stock / mínimo</th><th>Regla tradicional</th><th>Sugerencia contextual</th></tr></thead><tbody>@for (item of suggested(); track item.ingredientId) { <tr [class.critical-row]="isCritical(item)"><td><strong>{{ item.name }}</strong><small>{{ item.reason }}</small></td><td>{{ amount(item.stock) }} / {{ amount(item.minimumStock) }} {{ item.unit }}</td><td>{{ amount(item.traditionalBuy) }} {{ item.unit }}</td><td><strong>{{ amount(item.aiSuggestedBuy) }} {{ item.unit }}</strong></td></tr> }</tbody></table></div>
              @if (!suggested().length) { <div class="op-empty">No hay compras sugeridas con los datos actuales.</div> }
            </section>
            @if (recommendation.priceSuggestions.length) { <section class="op-panel repricing-panel" aria-labelledby="repricing-title"><p class="op-eyebrow">COSTOS Y PRECIOS DE VENTA</p><h2 id="repricing-title">Ajustes propuestos</h2><p>La propuesta compensa el cambio de costo por unidad. Al aprobar, se guardan estos precios para ventas futuras.</p><div class="op-table-wrap"><table class="op-table"><thead><tr><th>Producto</th><th>Actual</th><th>Propuesto</th><th>Motivo</th></tr></thead><tbody>@for (proposal of recommendation.priceSuggestions; track proposal.productId) { <tr><td><strong>{{ proposal.name }}</strong></td><td>{{ money(proposal.currentPrice) }}</td><td><strong>{{ money(proposal.suggestedPrice) }}</strong></td><td>{{ proposal.reason }}</td></tr> }</tbody></table></div></section> }
          </div>
          <aside class="op-panel review-panel" aria-labelledby="review-title"><p class="op-eyebrow">REVISIÓN HUMANA</p><h2 id="review-title">Decisión del administrador</h2><p>Revisa cantidades, supuestos y costo antes de aprobar una recomendación.</p>
            @if (recommendation.status === 'Pendiente') { <label class="op-label" for="review-note">Nota de revisión (opcional)</label><textarea id="review-note" class="op-input" rows="4" maxlength="500" [(ngModel)]="note" placeholder="Motivo o ajuste para el equipo"></textarea><div class="review-actions"><button class="op-button" type="button" [disabled]="reviewing()" (click)="review('Aprobada')">{{ reviewing() ? 'Guardando…' : recommendation.priceSuggestions.length ? 'Aprobar y aplicar precios' : 'Aprobar recomendación' }}</button><button class="op-button op-button--danger" type="button" [disabled]="reviewing()" (click)="review('Descartada')">Descartar</button></div> }
            @else { <p class="decision-final">La recomendación fue {{ recommendation.status === 'Aprobada' ? 'aprobada' : 'descartada' }}. Puedes generar una nueva con datos actualizados.</p> }
          </aside>
        </div>
      } @else { <div class="op-empty">Todavía no hay recomendaciones. Genera una para comparar métodos y decidir la compra.</div> }
      @if (history().length) { <section class="history-section" aria-labelledby="history-title"><h2 id="history-title">Historial reciente</h2><div class="history-list">@for (item of history(); track item.id) { <button type="button" [class.is-selected]="current()?.id === item.id" (click)="selectHistory(item)"><span>#{{ item.id }} · {{ dateTime(item.created_at) }}</span><strong>{{ item.status }}</strong></button> }</div></section> }
    </section>
  `,
  styleUrl: './recommendations-page.component.scss',
})
export class RecommendationsPageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  readonly sessionStore = inject(SessionStore);
  readonly amount = formatAmount;
  readonly money = formatMoney;
  readonly current = signal<RecommendationView | null>(null);
  readonly history = signal<ApiRecommendationHistoryItem[]>([]);
  readonly suggested = computed(() => this.current()?.suggestions.filter((item) => item.aiSuggestedBuy > 0) ?? []);
  readonly loading = signal(true);
  readonly generating = signal(false);
  readonly reviewing = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  note = '';

  ngOnInit(): void { this.loadHistory(true); }

  loadHistory(selectLatest: boolean): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.api.recommendationHistory().subscribe({
      next: (items) => { this.history.set(items); if (selectLatest && items.length) this.selectHistory(items[0]); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudo cargar el historial de recomendaciones.')); },
    });
  }

  selectHistory(item: ApiRecommendationHistoryItem): void {
    const legacyFallback = item.ai_text?.includes('IA externa no disponible') || item.ai_text?.includes('Configura GEMINI_API_KEY');
    const critical = (item.payload.suggestions ?? []).filter((entry) => entry.stock < entry.minimumStock);
    const summary = critical.length ? `Prioriza la reposición de ${critical.map((entry) => `${entry.name}: ${this.amount(entry.aiSuggestedBuy)} ${entry.unit}`).join('; ')}. Revisa las cantidades y los costos antes de aprobar.` : 'No hay insumos bajo mínimo en este análisis histórico.';
    this.current.set({ id: item.id, status: item.status, createdAt: item.created_at, suggestions: item.payload.suggestions ?? [], traditional: item.traditional ?? [], priceSuggestions: item.payload.priceSuggestions ?? [], waitingOrders: item.payload.waitingOrders ?? [], source: item.payload.source, ai: legacyFallback ? summary : item.ai_text, comparison: item.payload.comparison });
    this.note = item.review_note ?? '';
    this.success.set('');
  }

  generate(): void {
    if (this.generating() || this.sessionStore.session()?.source !== 'api') return;
    this.generating.set(true);
    this.error.set('');
    this.success.set('');
    this.api.generateRecommendations().subscribe({
      next: (result) => { this.current.set({ id: result.recommendationId, status: result.status, createdAt: result.createdAt, suggestions: result.suggestions, traditional: result.traditional, priceSuggestions: result.priceSuggestions ?? [], waitingOrders: result.waitingOrders ?? [], source: result.source, ai: result.ai, comparison: result.comparison }); this.note = ''; this.generating.set(false); this.loadHistory(false); },
      error: (error: unknown) => { this.generating.set(false); this.error.set(apiErrorMessage(error, 'No se pudo generar la recomendación.')); },
    });
  }

  review(decision: ReviewRecommendationRequest['decision']): void {
    const recommendation = this.current();
    if (!recommendation || recommendation.status !== 'Pendiente' || this.reviewing() || this.sessionStore.session()?.source !== 'api') return;
    this.reviewing.set(true);
    this.error.set('');
    this.api.reviewRecommendation(recommendation.id, { decision, note: this.note.trim() }).subscribe({
      next: ({ review, appliedPrices }) => { this.current.set({ ...recommendation, status: review.status }); this.reviewing.set(false); this.success.set(appliedPrices?.length ? `Recomendación aprobada. ${appliedPrices.length} precios de venta actualizados.` : `Recomendación ${review.status.toLowerCase()} y registrada.`); this.loadHistory(false); },
      error: (error: unknown) => { this.reviewing.set(false); this.error.set(apiErrorMessage(error, 'No se pudo guardar la revisión.')); },
    });
  }

  isCritical(item: ApiPurchaseSuggestion): boolean { return item.stock <= item.minimumStock; }

  dateTime(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' });
  }
}
