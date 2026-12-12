import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authResponse } from '../../testing/fixtures';
import { AuthService } from '../core/auth/auth.service';
import { LoginPage } from './login.page';
import { passwordStrength } from './register.page';
import { FormControl } from '@angular/forms';

/** User flow: open the sign-in page, submit credentials, land on the requested page. */
describe('Sign-in flow', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function render(returnUrl = '/my-list') {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.componentRef.setInput('returnUrl', returnUrl);
    await fixture.whenStable();
    // The poster wall requests the public catalogue; answer with an empty page.
    http.expectOne((r) => r.url === '/api/movies').flush({ content: [], page: 0, size: 36, totalElements: 0, totalPages: 0, last: true });
    return fixture;
  }

  function type(el: HTMLElement, selector: string, value: string): void {
    const input = el.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('does not call the API when the form is invalid', async () => {
    const fixture = await render();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    http.expectNone('/api/auth/login');
    expect(fixture.nativeElement.textContent).toContain('Enter a valid email address.');
  });

  it('signs in and navigates to the return URL', async () => {
    const fixture = await render('/my-list');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    type(fixture.nativeElement, '#email', 'viewer@test.dev');
    type(fixture.nativeElement, '#password', 'Passw0rd!');
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'viewer@test.dev', password: 'Passw0rd!' });
    req.flush(authResponse());

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/my-list');
  });

  it('shows the server error on bad credentials', async () => {
    const fixture = await render();
    type(fixture.nativeElement, '#email', 'viewer@test.dev');
    type(fixture.nativeElement, '#password', 'wrong');
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    http.expectOne('/api/auth/login').flush({ message: 'Invalid email or password' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Invalid email or password');
  });

  it('register password rule mirrors the backend', () => {
    expect(passwordStrength(new FormControl('short1'))).toEqual({ length: true });
    expect(passwordStrength(new FormControl('onlyletters'))).toEqual({ mix: true });
    expect(passwordStrength(new FormControl('Passw0rd!'))).toBeNull();
  });
});
