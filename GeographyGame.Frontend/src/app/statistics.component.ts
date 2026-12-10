import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Row } from './api.service';

type StatTab =
  | 'overview'
  | 'leaderboard'
  | 'effectiveness-leaderboard'
  | 'countries'
  | 'recent-photos'
  | 'player-stats'
  | 'country-photos';

interface StatTabItem {
  key: StatTab;
  label: string;
}

interface Metric {
  key: string;
  label: string;
  icon: string;
}

const statisticsLabels: Record<string, string> = {
  userId: 'ID ИГРОКА',
  login: 'ИГРОК',
  matchesPlayed: 'МАТЧИ',
  wins: 'ПОБЕДЫ',
  losses: 'ПОРАЖЕНИЯ',
  draws: 'НИЧЬИ',
  winRate: 'ПОБЕДЫ %',
  countryId: 'ID СТРАНЫ',
  countryName: 'СТРАНА',
  usersCount: 'ИГРОКИ',
  photosCount: 'ФОТОГРАФИИ',
  authorsCount: 'АВТОРЫ',
  percentage: 'ДОЛЯ %',
  id: 'ID',
  title: 'НАЗВАНИЕ',
  details: 'ОПИСАНИЕ',
  creationDate: 'СОЗДАНО',
  authorLogin: 'АВТОР'
};

@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './statistics.component.html'
})
export class StatisticsComponent implements OnInit {
  readonly tabs: StatTabItem[] = [
    { key: 'overview', label: 'Обзор' },
    { key: 'leaderboard', label: 'Рейтинг игроков' },
    { key: 'effectiveness-leaderboard', label: 'Эффективность' },
    { key: 'countries', label: 'Страны и фото' },
    { key: 'recent-photos', label: 'Новые фотографии' },
    { key: 'player-stats', label: 'Игрок по ID' },
    { key: 'country-photos', label: 'Фото по стране' }
  ];

  readonly metrics: Metric[] = [
    { key: 'totalUsers', label: 'Игроков', icon: '♙' },
    { key: 'totalCountries', label: 'Стран', icon: '◎' },
    { key: 'totalPhotos', label: 'Фотографий', icon: '▧' },
    { key: 'totalMatches', label: 'Матчей', icon: '⚑' },
    { key: 'completedMatches', label: 'Завершено', icon: '✓' },
    { key: 'waitingMatches', label: 'Ожидают', icon: '◷' }
  ];

  tab = signal<StatTab>('overview');
  overview = signal<Row | null>(null);
  data = signal<Row[]>([]);
  error = signal('');
  recordId = 1;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  select(tab: StatTab): void {
    this.tab.set(tab);
    this.error.set('');
    this.load();
  }

  load(): void {
    const tab = this.tab();
    this.error.set('');

    if (tab === 'overview') {
      this.api.stats<Row>('overview').subscribe({
        next: value => this.overview.set(value),
        error: () => {
          this.error.set(
            'Не удалось загрузить статистику. Запустите backend на http://localhost:5182.'
          );
        }
      });
      return;
    }

    const needsRecordId = tab === 'player-stats' || tab === 'country-photos';
    if (needsRecordId && this.recordId < 1) {
      this.error.set('Введите ID от 1.');
      return;
    }

    const path = this.getStatisticsPath(tab);
    this.api.stats<Row[] | Row>(path).subscribe({
      next: value => {
        this.data.set(Array.isArray(value) ? value : value ? [value] : []);
      },
      error: err => {
        this.error.set(
          err.status === 404
            ? 'Запись не найдена.'
            : `Не удалось загрузить раздел (${err.status}).`
        );
      }
    });
  }

  columns(): string[] {
    return this.data().length ? Object.keys(this.data()[0]) : [];
  }

  label(key: string): string {
    return statisticsLabels[key] ?? key.toUpperCase();
  }

  format(value: unknown): string {
    if (value === null || value === undefined) {
      return '—';
    }

    if (typeof value === 'number' && value > 0 && value < 1) {
      return `${(value * 100).toFixed(1)}%`;
    }

    return String(value);
  }

  private getStatisticsPath(tab: StatTab): string {
    switch (tab) {
      case 'leaderboard':
        return 'leaderboard?limit=20';
      case 'effectiveness-leaderboard':
        return 'effectiveness-leaderboard?limit=20';
      case 'countries':
        return 'countries';
      case 'recent-photos':
        return 'recent-photos?limit=20';
      case 'player-stats':
        return `users/${this.recordId}`;
      case 'country-photos':
        return `photos-by-country/${this.recordId}`;
      case 'overview':
        return 'overview';
    }
  }
}
