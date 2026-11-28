import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { OrderPreviewComponent } from '../order-preview/order-preview.component';

@Component({
  selector: 'app-landing-hero',
  standalone: true,
  imports: [RouterLink, IconComponent, OrderPreviewComponent],
  template: `
    <section class="hero page-wrap" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span></span> Hackathon Cochabamba · Caso gastronómico</p>
        <h1 id="hero-title">Cada pedido en su lugar. <em>Cada insumo bajo control.</em></h1>
        <p class="hero-description">Una operación conectada para que caja, cocina y administración trabajen sobre el mismo pedido, las mismas existencias y costos actualizados.</p>
        <div class="hero-actions">
          <a class="button button-primary" routerLink="/acceso">Entrar a la demo <app-icon name="arrow-right" /></a>
          <a class="text-link" href="#solucion">Conocer el sistema</a>
        </div>
        <div class="proof-line"><span>3 perfiles de trabajo</span><span aria-hidden="true">·</span><span>5 productos del menú</span><span aria-hidden="true">·</span><span>1 flujo operativo</span></div>
      </div>
      <app-order-preview />
    </section>
  `,
  styleUrl: './landing-hero.component.scss',
})
export class LandingHeroComponent {}
