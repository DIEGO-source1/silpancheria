import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { PublicNavbarComponent } from '../../../../shared/navigation/public-navbar/public-navbar.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink, IconComponent, PublicNavbarComponent],
  template: `
    <app-public-navbar />

    <main>
      <section class="hero page-wrap" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> Hackathon Cochabamba · Caso gastronómico</p>
          <h1 id="hero-title">Cada pedido en su lugar. <em>Cada insumo bajo control.</em></h1>
          <p class="hero-description">
            Una operación conectada para que caja, cocina y administración trabajen sobre el mismo pedido,
            las mismas existencias y costos actualizados.
          </p>
          <div class="hero-actions">
            <a class="button button-primary" routerLink="/acceso">
              Entrar a la demo <app-icon name="arrow-right" />
            </a>
            <a class="text-link" href="#solucion">Conocer el sistema</a>
          </div>
          <div class="proof-line">
            <span>3 perfiles de trabajo</span><span aria-hidden="true">·</span>
            <span>5 productos del menú</span><span aria-hidden="true">·</span>
            <span>1 flujo operativo</span>
          </div>
        </div>

        <div class="hero-visual" aria-label="Vista ilustrativa del flujo de un pedido" role="img">
          <div class="visual-note">Escenario oficial · Pedido 101</div>
          <article class="order-card">
            <div class="order-topline"><span class="order-dot"></span> MESA 3 <span>12:15</span></div>
            <div class="order-title"><div><small>COMANDA</small><h2>Un pedido, dos áreas</h2></div><span class="order-number">#101</span></div>
            <div class="order-row"><span class="food-mark">S</span><span><strong>Silpancho clásico</strong><small>Cocina · 6 unidades</small></span><span class="order-state">En cocina</span></div>
            <div class="order-row"><span class="drink-mark">J</span><span><strong>Jugo de naranja</strong><small>Barra · 4 unidades</small></span><span class="order-state is-ready">En barra</span></div>
            <div class="order-total"><span>Total del pedido</span><strong>Bs 208</strong></div>
          </article>
          <div class="stock-card meat-card"><span class="stock-icon"><app-icon name="package" /></span><span><small>Carne disponible</small><strong>440 g</strong></span><b>Reponer</b></div>
          <div class="stock-card orange-card"><span class="orange-swatch"></span><span><small>Naranja disponible</small><strong>500 g</strong></span><b>Reponer</b></div>
        </div>
      </section>

      <section class="solution-section" id="solucion" aria-labelledby="solution-title">
        <div class="page-wrap solution-inner">
          <div class="section-heading">
            <p class="eyebrow">La operación, conectada</p>
            <h2 id="solution-title">Menos pasos sueltos entre el pedido y la mesa.</h2>
            <p>Un recorrido claro para cada persona del equipo, desde caja hasta el control del negocio.</p>
          </div>
          <div class="role-grid">
            <article class="role-card">
              <span class="role-number">01</span><app-icon name="orders" />
              <h3>Caja toma el pedido</h3>
              <p>Registra mesa o para llevar, elige productos del menú y confirma el total.</p>
            </article>
            <article class="role-card">
              <span class="role-number">02</span><app-icon name="chef" />
              <h3>Cocina y barra preparan</h3>
              <p>Reciben sus comandas separadas y actualizan el avance hasta que todo esté listo.</p>
            </article>
            <article class="role-card">
              <span class="role-number">03</span><app-icon name="chart" />
              <h3>Administración decide</h3>
              <p>Revisa existencias, costos, márgenes y recomendaciones antes de actuar.</p>
            </article>
          </div>
        </div>
      </section>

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
          <p class="impact-footnote">El cálculo del costo es determinista. La recomendación de compra queda para revisión del administrador.</p>
        </div>
      </section>
    </main>

    <footer class="public-footer"><div class="page-wrap"><span>Silpanchería El Valle</span><span>Gestión inteligente para la cocina cochabambina</span></div></footer>
  `,
  styleUrl: './landing-page.component.scss',
})
export class LandingPageComponent {}
