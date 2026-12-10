import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, CountryImageField, EntityKind, Row } from './api.service';
import { AuthService } from './auth.service';

interface Field {
  key: string;
  label: string;
  type?: string;
  valueType?: 'number';
  required?: boolean;
  hint?: string;
}

const schemas: Record<EntityKind, Field[]> = {
  countries: [
    { key: 'name', label: 'Название', required: true },
    { key: 'flagImgPath', label: 'Путь к флагу' },
    { key: 'onMapImgPath', label: 'Путь к положению на карте' },
    { key: 'outlineImgPath', label: 'Путь к контуру' }
  ],
  users: [
    { key: 'login', label: 'Логин', required: true },
    {
      key: 'password',
      label: 'Пароль',
      type: 'password',
      required: true,
      hint: 'Не менее 8 символов. При редактировании оставьте поле пустым, чтобы не менять пароль.'
    },
    {
      key: 'countryId',
      label: 'Страна',
      type: 'country-select',
      valueType: 'number',
      required: true
    }
  ],
  matches: [
    {
      key: 'player1Id',
      label: 'Игрок 1',
      type: 'player-select',
      valueType: 'number',
      required: true
    },
    {
      key: 'player2Id',
      label: 'Игрок 2',
      type: 'player-select',
      valueType: 'number',
      required: true
    },
    { key: 'player1Score', label: 'Счёт игрока 1', type: 'number', required: true },
    { key: 'player2Score', label: 'Счёт игрока 2', type: 'number', required: true },
    { key: 'startedAt', label: 'Начат', type: 'datetime-local' },
    { key: 'finishedAt', label: 'Завершён', type: 'datetime-local' },
    {
      key: 'status',
      label: 'Статус',
      type: 'status-select',
      valueType: 'number',
      required: true,
      hint: '0 — ожидание, 1 — игра, 2 — завершён, 3 — отменён.'
    }
  ],
  photos: [
    { key: 'title', label: 'Заголовок', required: true },
    { key: 'details', label: 'Описание', type: 'textarea' },
    {
      key: 'countryId',
      label: 'Страна',
      type: 'country-select',
      valueType: 'number',
      required: true
    },
    {
      key: 'userId',
      label: 'Автор',
      type: 'player-select',
      valueType: 'number',
      required: true
    },
    { key: 'creationDate', label: 'Дата создания', type: 'datetime-local' },
    { key: 'editDate', label: 'Дата изменения', type: 'datetime-local' }
  ]
};

const titles: Record<EntityKind, string> = {
  countries: 'Страны',
  users: 'Игроки',
  matches: 'Матчи',
  photos: 'Фотографии'
};

const icons: Record<EntityKind, string> = {
  countries: '◎',
  users: '♙',
  matches: '⚑',
  photos: '▧'
};

const columnLabels: Record<string, string> = {
  id: 'Id',
  name: 'СТРАНА',
  flagImgPath: 'ФЛАГ',
  onMapImgPath: 'ПОЛОЖЕНИЕ НА КАРТЕ',
  outlineImgPath: 'КОНТУР',
  login: 'ЛОГИН',
  countryId: 'СТРАНА',
  registrationDate: 'РЕГИСТРАЦИЯ',
  matches: 'МАТЧИ',
  wins: 'ПОБЕДЫ',
  player1Id: 'ИГРОК 1',
  player2Id: 'ИГРОК 2',
  player1Score: 'СЧЁТ 1',
  player2Score: 'СЧЁТ 2',
  winnerId: 'ПОБЕДИТЕЛЬ',
  createdAt: 'СОЗДАН',
  startedAt: 'НАЧАТ',
  finishedAt: 'ЗАВЕРШЁН',
  status: 'СТАТУС',
  title: 'НАЗВАНИЕ',
  details: 'ОПИСАНИЕ',
  userId: 'АВТОР',
  creationDate: 'ДАТА СОЗДАНИЯ',
  editDate: 'ИЗМЕНЕНО'
};

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './catalog.component.html'
})
export class CatalogComponent implements OnInit {
  kind: EntityKind = 'countries';
  title = titles.countries;
  icon = icons.countries;
  fields = schemas.countries;

  rows: Row[] = [];
  countryOptions: Row[] = [];
  playerOptions: Row[] = [];
  query = '';
  view: 'table' | 'cards' = 'table';
  sortKey = '';
  sortAsc = true;
  columns: string[] = [];

  loading = signal(true);
  error = signal('');
  editing = signal(false);
  saving = signal(false);
  formError = signal('');
  draft: Row = {};
  editingId: number | null = null;
  selectedImages: Partial<Record<CountryImageField, File>> = {};

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    readonly auth: AuthService
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.kind = data['kind'] as EntityKind;
      this.title = titles[this.kind];
      this.icon = icons[this.kind];
      this.fields = schemas[this.kind];
      this.loadReferenceOptions();
      this.load();
    });
  }

  private loadReferenceOptions(): void {
    this.countryOptions = [];
    this.playerOptions = [];

    if (this.kind === 'users' || this.kind === 'photos') {
      this.api.list('countries').subscribe({
        next: countries => this.countryOptions = countries,
        error: err => this.error.set(`Не удалось загрузить список стран (${err.status}).`)
      });
    }

    if (this.kind === 'matches' || this.kind === 'photos') {
      this.api.list('users').subscribe({
        next: users => this.playerOptions = users,
        error: err => this.error.set(`Не удалось загрузить список игроков (${err.status}).`)
      });
    }
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');

    this.api.list(this.kind).subscribe({
      next: rows => {
        this.rows = rows;
        this.columns = rows.length
          ? Object.keys(rows[0]).filter(key => key !== 'passwordHash')
          : schemas[this.kind].map(field => field.key);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.error.set(
          err.status === 0
            ? 'Не удалось подключиться к API. Запустите backend на http://localhost:5182.'
            : `Ошибка API (${err.status}). Проверьте права доступа и подключение.`
        );
      }
    });
  }

  get filteredRows(): Row[] {
    const query = this.query.trim().toLocaleLowerCase('ru');

    return this.rows.filter(row => {
      if (!query) {
        return true;
      }

      return Object.entries(row).some(([key, value]) => {
        return key !== 'passwordHash'
          && String(value ?? '').toLocaleLowerCase('ru').includes(query);
      });
    });
  }

  get sortedRows(): Row[] {
    return [...this.filteredRows].sort((first, second) => {
      const firstValue = first[this.sortKey];
      const secondValue = second[this.sortKey];

      const comparison = typeof firstValue === 'number' && typeof secondValue === 'number'
        ? firstValue - secondValue
        : String(firstValue ?? '').localeCompare(
          String(secondValue ?? ''),
          'ru',
          { numeric: true }
        );

      return (this.sortAsc ? 1 : -1) * comparison;
    });
  }

  sortBy(key: string): void {
    if (this.sortKey === key) {
      this.sortAsc = !this.sortAsc;
      return;
    }

    this.sortKey = key;
    this.sortAsc = true;
  }

  columnLabel(key: string): string {
    return columnLabels[key] ?? key.toUpperCase();
  }

  displayValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '—';
    }

    return String(value);
  }

  displayColumnValue(key: string, value: unknown): string {
    return key === 'countryId'
      ? this.countryName(value)
      : this.displayValue(value);
  }

  countryName(id: unknown): string {
    if (id === null || id === undefined || id === '') {
      return '—';
    }

    const country = this.countryOptions.find(
      option => Number(option['id']) === Number(id)
    );

    return country
      ? String(country['name'] ?? id)
      : String(id);
  }

  isDate(key: string): boolean {
    return /date|at$/i.test(key);
  }

  isImage(key: string): boolean {
    return ['flagImgPath', 'onMapImgPath', 'outlineImgPath'].includes(key);
  }

  isCountryImageField(key: string): key is CountryImageField {
    return ['flagImgPath', 'onMapImgPath', 'outlineImgPath'].includes(key);
  }

  selectedImageName(key: string): string {
    return this.isCountryImageField(key)
      ? this.selectedImages[key]?.name ?? ''
      : '';
  }

  onImageSelected(event: Event, key: string): void {
    if (!this.isCountryImageField(key)) {
      return;
    }

    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.formError.set('Выберите PNG, JPG, WEBP или GIF размером до 5 МБ.');
      input.value = '';
      return;
    }

    this.selectedImages[key] = file;
    this.formError.set('');
  }

  imageUrl(value: unknown): string {
    return this.displayValue(value).replace('/images/maps/', '/images/positions/');
  }

  hideBrokenImage(event: Event): void {
    (event.currentTarget as HTMLImageElement).style.display = 'none';
  }

  formatDate(value: unknown): string {
    if (!value) {
      return '—';
    }

    const date = new Date(String(value));
    if (isNaN(date.getTime())) {
      return String(value);
    }

    return new Intl.DateTimeFormat('ru-RU', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  }

  primary(row: Row): string {
    return String(row['name'] ?? row['title'] ?? row['login'] ?? `Матч ${row['id']}`);
  }

  cardColumns(row: Row): string[] {
    return Object.keys(row)
      .filter(key => !['id', 'passwordHash'].includes(key))
      .slice(0, 4);
  }

  statusText(value: unknown): string {
    return ['Ожидание', 'Идёт игра', 'Завершён', 'Отменён'][Number(value)] ?? String(value);
  }

  statusClass(value: unknown): string {
    return `status status-${Number(value)}`;
  }

  isFieldRequired(field: Field): boolean {
    if (this.kind === 'users' && field.key === 'password' && this.editingId !== null) {
      return false;
    }

    return !!field.required;
  }

  openCreate(): void {
    this.editingId = null;
    this.draft = {};
    if (this.kind === 'users') {
      this.draft = { password: '', countryId: null };
    }
    if (this.kind === 'matches') {
      this.draft = {
        player1Id: null,
        player2Id: null,
        player1Score: 0,
        player2Score: 0,
        status: null
      };
    }
    this.selectedImages = {};
    this.formError.set('');
    this.editing.set(true);
  }

  openEdit(row: Row): void {
    this.editingId = Number(row['id']);
    this.draft = { ...row };
    if (this.kind === 'users') {
      this.draft['password'] = '';
    }
    this.selectedImages = {};

    for (const key of Object.keys(this.draft)) {
      if (this.isDate(key) && this.draft[key]) {
        this.draft[key] = String(this.draft[key]).slice(0, 16);
      }
    }

    this.formError.set('');
    this.editing.set(true);
  }

  close(): void {
    this.editing.set(false);
    this.selectedImages = {};
  }

  save(form: { valid: boolean | null }): void {
    if (!form.valid) {
      return;
    }

    this.saving.set(true);
    this.formError.set('');

    const payload: Row = { ...this.draft };
    if (this.editingId !== null) {
      payload['id'] = this.editingId;
    }

    for (const field of this.fields) {
      if (
        (field.type === 'number' || field.valueType === 'number')
        && payload[field.key] !== ''
        && payload[field.key] !== undefined
        && payload[field.key] !== null
      ) {
        payload[field.key] = Number(payload[field.key]);
      }
    }

    if (this.kind === 'users') {
      delete payload['passwordHash'];
      delete payload['registrationDate'];
      delete payload['matches'];
      delete payload['wins'];
    }

    if (this.kind === 'matches') {
      const firstScore = Number(payload['player1Score']);
      const secondScore = Number(payload['player2Score']);
      payload['winnerId'] = firstScore === secondScore
        ? null
        : firstScore > secondScore
          ? Number(payload['player1Id'])
          : Number(payload['player2Id']);
    }

    this.api.save(this.kind, payload, this.editingId ?? undefined).subscribe({
      next: result => {
        if (this.kind !== 'countries') {
          this.finishSave();
          return;
        }

        const savedRow = result as Row | null;
        const countryId = this.editingId ?? Number(savedRow?.['id']);
        if (!countryId) {
          this.saving.set(false);
          this.formError.set('Страна сохранена, но сервер не вернул её ID для загрузки изображений.');
          return;
        }

        this.editingId = countryId;
        const images = Object.entries(this.selectedImages) as [CountryImageField, File][];
        this.uploadImages(countryId, images, 0);
      },
      error: err => {
        this.saving.set(false);
        const apiMessage = this.apiErrorMessage(err);
        this.formError.set(apiMessage ?? (
          err.status === 401 || err.status === 403
            ? 'Недостаточно прав. Войдите под администратором.'
            : `Не удалось сохранить запись (${err.status}).`
        ));
      }
    });
  }

  private uploadImages(
    countryId: number,
    images: [CountryImageField, File][],
    index: number
  ): void {
    if (index >= images.length) {
      this.finishSave();
      return;
    }

    const [field, file] = images[index];
    this.api.uploadCountryImage(countryId, field, file).subscribe({
      next: result => {
        this.draft[field] = result.path;
        delete this.selectedImages[field];
        this.uploadImages(countryId, images, index + 1);
      },
      error: err => {
        this.saving.set(false);
        this.formError.set(
          err.status === 401 || err.status === 403
            ? 'Недостаточно прав для загрузки изображений. Войдите под администратором.'
            : `Не удалось загрузить изображение (${err.status}). Проверьте формат и размер файла.`
        );
      }
    });
  }

  private finishSave(): void {
    this.saving.set(false);
    this.close();
    this.load();
  }

  private apiErrorMessage(error: { error?: unknown }): string | null {
    const body = error.error;
    if (typeof body === 'string' && body.trim()) {
      return this.safeApiErrorText(body);
    }

    if (!body || typeof body !== 'object') {
      return null;
    }

    const response = body as Record<string, unknown>;
    if (typeof response['message'] === 'string' && response['message'].trim()) {
      return this.safeApiErrorText(response['message']);
    }

    if (typeof response['detail'] === 'string' && response['detail'].trim()) {
      return this.safeApiErrorText(response['detail']);
    }

    const errors = response['errors'];
    if (errors && typeof errors === 'object') {
      const messages = Object.values(errors as Record<string, unknown>)
        .flatMap(value => Array.isArray(value) ? value : [value])
        .filter((value): value is string => typeof value === 'string');

      if (messages.length) {
        return this.safeApiErrorText(messages.join(' '));
      }
    }

    return null;
  }

  private safeApiErrorText(message: string): string {
    if (/PasswordHash.*required|The PasswordHash field is required/i.test(message)) {
      return 'Backend запущен со старой версией. Остановите его и запустите заново из GeographyGame.Backend командой: dotnet run --launch-profile http.';
    }

    if (message.includes('Match_player_1_id_fkey')) {
      return 'Игрок 1 с указанным ID не найден. Выберите существующего игрока на странице «Игроки».';
    }

    if (message.includes('Match_player_2_id_fkey')) {
      return 'Игрок 2 с указанным ID не найден. Выберите существующего игрока на странице «Игроки».';
    }

    if (message.includes('Match_winner_id_fkey')) {
      return 'Победитель с указанным ID не найден. Выберите существующего игрока.';
    }

    if (/Exception|PostgresException|DbUpdateException| at [\w.]+\(/i.test(message)) {
      return 'База данных отклонила матч. Проверьте, что ID игроков существуют на странице «Игроки», а победитель — один из участников.';
    }

    return message;
  }

  remove(row: Row): void {
    if (!confirm(`Удалить «${this.primary(row)}»?`)) {
      return;
    }

    const id = Number(row['id']);
    this.api.remove(this.kind, id).subscribe({
      next: () => this.load(),
      error: err => {
        if (err.status === 409) {
          this.error.set('Страну нельзя удалить: к ней привязаны фотографии.');
          return;
        }

        if (err.status === 401 || err.status === 403) {
          this.error.set('Недостаточно прав для удаления.');
          return;
        }

        this.error.set(`Не удалось удалить запись (${err.status}).`);
      }
    });
  }
}
