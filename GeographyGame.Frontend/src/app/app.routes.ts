import { Routes } from '@angular/router';
import { CatalogComponent } from './catalog.component';
import { StatisticsComponent } from './statistics.component';
import { LoginComponent } from './login.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'countries'
  },
  {
    path: 'countries',
    component: CatalogComponent,
    data: { kind: 'countries' }
  },
  {
    path: 'users',
    component: CatalogComponent,
    data: { kind: 'users' }
  },
  {
    path: 'matches',
    component: CatalogComponent,
    data: { kind: 'matches' }
  },
  {
    path: 'photos',
    component: CatalogComponent,
    data: { kind: 'photos' }
  },
  {
    path: 'statistics',
    component: StatisticsComponent
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: '**',
    redirectTo: 'countries'
  }
];
