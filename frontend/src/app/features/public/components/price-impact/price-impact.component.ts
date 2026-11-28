import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-price-impact',
  standalone: true,
  imports: [RouterLink, IconComponent],
  template: `
    <section class="flow-section page-wrap" id="flujo" aria-labelledby="flow-title">
      <div class="flow-copy">
        <p class="eyebrow">Datos que siguen el ritmo</p>
        <h2 id="flow-title">El cambio de precio también llega a la decisión.</h2>
        <p>Cuando cambia el costo de un insumo, el sistema recalcula el costo de las recetas afectadas y señala los productos que conviene revisar.</p>
        <a class="text-link" routerLink="/acceso">Recorrer la demo <app-icon name="arrow-right" /></a>
      </div>
      <div class="impact-card">
        <div class="impact-heading"><span>CAMBIO DE PROVEEDOR</span><span class="impact-tag">Escenario</span></div>
        <div class="price-change"><div><small>Carne de res · precio anterior</small><strong>Bs 48 <span>/ kg</span></strong></div><span class="change-arrow">→</span><div><small>Nuevo precio</small><strong class="new-price">Bs 56 <span>/ kg</span></strong></div></div>
        <div class="impact-divider"></div>
        <div class="impact-result"><span><app-icon name="sparkles" /> Costo del silpancho clásico</span><strong>Bs 11,40 <b>→</b> Bs 12,52</strong></div>
        <p class="impact-footnote">El costo se calcula de forma determinista. La recomendación de compra queda para revisión del administrador.</p>
      </div>
    </section>
  `,
  styleUrl: './price-impact.component.scss',
})
export class PriceImpactComponent {}
