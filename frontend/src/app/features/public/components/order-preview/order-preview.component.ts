import { Component } from '@angular/core';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-order-preview',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="hero-visual" aria-label="Vista ilustrativa del pedido 101 del escenario oficial" role="img">
      <div class="visual-note">Escenario oficial · Pedido 101</div>
      <article class="order-card">
        <div class="order-topline"><span class="order-dot"></span> MESA 3 <span>12:15</span></div>
        <div class="order-title"><div><small>COMANDA</small><h2>Un pedido, dos áreas</h2></div><span class="order-number">#101</span></div>
        <div class="order-row"><span class="food-mark">S</span><span><strong>Silpancho clásico</strong><small>Cocina · 6 unidades</small></span><span class="order-state">En cocina</span></div>
        <div class="order-row"><span class="drink-mark">J</span><span><strong>Jugo de naranja</strong><small>Barra · 4 unidades</small></span><span class="order-state">En barra</span></div>
        <div class="order-total"><span>Total del pedido</span><strong>Bs 208</strong></div>
      </article>
      <div class="stock-card meat-card"><span class="stock-icon"><app-icon name="package" /></span><span><small>Carne disponible</small><strong>440 g</strong></span><b>Reponer</b></div>
      <div class="stock-card orange-card"><span class="orange-swatch"></span><span><small>Naranja disponible</small><strong>500 g</strong></span><b>Reponer</b></div>
    </div>
  `,
  styleUrl: './order-preview.component.scss',
})
export class OrderPreviewComponent {}
