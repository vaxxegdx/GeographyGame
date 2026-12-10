import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type EntityKind = 'countries' | 'users' | 'matches' | 'photos';
export type Row = Record<string, string | number | boolean | null | undefined>;
export type CountryImageField = 'flagImgPath' | 'onMapImgPath' | 'outlineImgPath';

const API = '';

interface EndpointConfig {
  path: string;
  label: string;
}

const endpoints: Record<EntityKind, EndpointConfig> = {
  countries: { path: 'Country', label: 'Страны' },
  users: { path: 'User', label: 'Игроки' },
  matches: { path: 'Match', label: 'Матчи' },
  photos: { path: 'TravelPhoto', label: 'Фотографии' }
};

@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly config = endpoints;

  constructor(private readonly http: HttpClient) {}

  list(kind: EntityKind): Observable<Row[]> {
    return this.http.get<Row[]>(`${API}/${endpoints[kind].path}`);
  }

  get(kind: EntityKind, id: number): Observable<Row> {
    return this.http.get<Row>(`${API}/${endpoints[kind].path}/${id}`);
  }

  save(kind: EntityKind, row: Row, id?: number): Observable<unknown> {
    const root = `${API}/${endpoints[kind].path}`;

    if (id) {
      return this.http.put(`${root}/update/${id}`, row);
    }

    return this.http.post(`${root}/new`, row);
  }

  uploadCountryImage(
    id: number,
    field: CountryImageField,
    file: File
  ): Observable<{ path: string }> {
    const imageType: Record<CountryImageField, string> = {
      flagImgPath: 'flag',
      onMapImgPath: 'position',
      outlineImgPath: 'outline'
    };
    const data = new FormData();
    data.append('file', file);

    return this.http.post<{ path: string }>(
      `${API}/Country/${id}/images/${imageType[field]}`,
      data
    );
  }

  remove(kind: EntityKind, id: number): Observable<unknown> {
    return this.http.delete(`${API}/${endpoints[kind].path}/delete/${id}`);
  }

  stats<T>(path: string): Observable<T> {
    return this.http.get<T>(`${API}/Statistics/${path}`);
  }
}
