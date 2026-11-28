import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdministrationApiService } from '../../../../core/api/administration-api.service';
import { apiErrorMessage } from '../../../../core/api/api-error';
import { ApiInventoryItem, ApiWasteRecord } from '../../../../core/api/contracts';
import { asNumber, formatAmount } from '../../../../core/api/format';
import { InventoryApiService } from '../../../../core/api/inventory-api.service';
import { SessionStore } from '../../../../core/auth/session.store';

@Component({
  selector: 'app-waste-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="op-shell">
      <header class="op-header"><div><p class="op-eyebrow">ADMINISTRACIÓN · CONTROL DE PÉRDIDAS</p><h1 class="op-title">Mermas</h1><p class="op-lede">Registra pérdidas de insumos y mantén las existencias alineadas con la operación.</p></div><a class="op-button op-button--secondary" routerLink="/app/administracion/inventario">Ver inventario</a></header>
      @if (sessionStore.session()?.source === 'demo') { <p class="op-info">Inicia sesión como administrador para consultar y registrar mermas reales. <a routerLink="/acceso">Ir al acceso</a>.</p> }
      @if (error()) { <p class="op-error" role="alert">{{ error() }}</p> }
      @if (success()) { <p class="op-info" role="status">{{ success() }}</p> }
      @if (loading()) { <div class="op-empty">Cargando mermas e insumos…</div> }
      @else { <div class="waste-layout"><section class="op-panel" aria-labelledby="register-title"><p class="op-eyebrow">NUEVO REGISTRO</p><h2 id="register-title">Registrar una merma</h2><form (ngSubmit)="submit()"><label class="op-label" for="ingredient">Insumo</label><select id="ingredient" name="ingredient" class="op-input" [ngModel]="ingredientId()" (ngModelChange)="ingredientId.set($event)" required><option value="">Selecciona un insumo</option>@for (item of inventory(); track item.id) { <option [value]="item.id">{{ item.name }} · {{ amount(item.stock) }} {{ item.unit }}</option> }</select>
              @if (selected(); as item) { <p class="stock-note">Disponible: <strong>{{ amount(item.stock) }} {{ item.unit }}</strong> · mínimo {{ amount(item.minimum_stock) }} {{ item.unit }}</p> }
              <label class="op-label" for="quantity">Cantidad perdida {{ selected() ? '(' + selected()?.unit + ')' : '' }}</label><input id="quantity" name="quantity" class="op-input" type="number" min="0.001" [step]="selected()?.unit === 'unid' ? 1 : 0.001" [max]="selected()?.stock ?? null" [(ngModel)]="quantity" required />
              <label class="op-label" for="reason">Motivo</label><textarea id="reason" name="reason" class="op-input" rows="3" maxlength="250" [(ngModel)]="reason" placeholder="Describe la pérdida" required></textarea>
              <button class="op-button submit-button" type="submit" [disabled]="saving() || sessionStore.session()?.source !== 'api'">{{ saving() ? 'Registrando…' : 'Registrar merma' }}</button></form></section>
          <section class="op-panel" aria-labelledby="history-title"><div class="history-head"><div><p class="op-eyebrow">HISTORIAL</p><h2 id="history-title">Pérdidas registradas</h2></div><button class="refresh-button" type="button" (click)="loadData()">Actualizar</button></div>
            @if (!records().length) { <div class="op-empty">Aún no hay mermas registradas.</div> }
            @else { <div class="records-list">@for (record of records(); track record.id) { <article><div><strong>{{ record.ingredient_name }}</strong><small>{{ date(record.recorded_at) }} · {{ record.reason }}</small></div><span>{{ amount(record.quantity) }} {{ unitFor(record) }}</span></article> }</div> }
          </section></div> }
    </section>
  `,
  styleUrl: './waste-page.component.scss',
})
export class WastePageComponent implements OnInit {
  private readonly api = inject(AdministrationApiService);
  private readonly inventoryApi = inject(InventoryApiService);
  readonly sessionStore = inject(SessionStore);
  readonly amount = formatAmount;
  readonly inventory = signal<ApiInventoryItem[]>([]);
  readonly records = signal<ApiWasteRecord[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly ingredientId = signal('');
  readonly selected = computed(() => this.inventory().find((item) => item.id === this.ingredientId()));
  quantity: number | null = null;
  reason = '';

  ngOnInit(): void { this.loadData(); }

  loadData(): void {
    if (this.sessionStore.session()?.source !== 'api') { this.loading.set(false); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({ inventory: this.inventoryApi.inventory(), records: this.api.wasteRecords() }).subscribe({
      next: ({ inventory, records }) => { this.inventory.set(inventory); this.records.set(records); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(apiErrorMessage(error, 'No se pudieron cargar las mermas.')); },
    });
  }

  submit(): void {
    const item = this.selected();
    const quantity = Number(this.quantity);
    if (!item || !Number.isFinite(quantity) || quantity <= 0 || quantity > asNumber(item.stock) || (item.unit === 'unid' && !Number.isInteger(quantity)) || !this.reason.trim()) {
      this.error.set('Selecciona un insumo, una cantidad válida dentro del stock y un motivo.');
      return;
    }
    if (this.saving() || this.sessionStore.session()?.source !== 'api') return;
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    this.api.registerWaste({ ingredientId: item.id, quantity, reason: this.reason.trim() }).subscribe({
      next: () => { this.saving.set(false); this.success.set('Merma registrada. Las existencias fueron actualizadas.'); this.ingredientId.set(''); this.quantity = null; this.reason = ''; this.loadData(); },
      error: (error: unknown) => { this.saving.set(false); this.error.set(apiErrorMessage(error, 'No se pudo registrar la merma.')); },
    });
  }

  unitFor(record: ApiWasteRecord): string { return this.inventory().find((item) => item.id === record.ingredient_id)?.unit ?? ''; }

  date(value: string): string {
    const day = value.slice(0, 10).split('-');
    return day.length === 3 ? `${day[2]}/${day[1]}/${day[0]}` : value;
  }
}
