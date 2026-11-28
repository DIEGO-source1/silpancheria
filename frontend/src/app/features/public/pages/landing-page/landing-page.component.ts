import { Component } from '@angular/core';
import { LandingHeroComponent } from '../../components/landing-hero/landing-hero.component';
import { PriceImpactComponent } from '../../components/price-impact/price-impact.component';
import { RoleOverviewComponent } from '../../components/role-overview/role-overview.component';
import { PublicNavbarComponent } from '../../../../shared/navigation/public-navbar/public-navbar.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [PublicNavbarComponent, LandingHeroComponent, RoleOverviewComponent, PriceImpactComponent],
  template: `
    <app-public-navbar />
    <main>
      <app-landing-hero />
      <app-role-overview />
      <app-price-impact />
    </main>
    <footer class="public-footer"><div><span>Silpanchería El Valle</span><span>Gestión inteligente para la cocina cochabambina</span></div></footer>
  `,
  styles: `
    :host { display: block; }
    .public-footer { border-top: 1px solid var(--color-line); background: #fffefa; }
    .public-footer > div { display: flex; width: min(100% - 3rem, 1160px); min-height: 76px; align-items: center; justify-content: space-between; margin-inline: auto; color: #78847c; font-size: .72rem; }
    .public-footer > div span:first-child { color: var(--color-forest); font-weight: 700; }
    @media (max-width: 700px) {
      .public-footer > div { width: min(100% - 2rem, 1160px); align-items: flex-start; flex-direction: column; justify-content: center; gap: .35rem; padding-block: 1rem; }
    }
  `,
})
export class LandingPageComponent {}
