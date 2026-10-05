import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should set isLoading to true on ngOnInit and then false after timeout', (done) => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.ngOnInit();
    expect(app.isLoading).toBe(true);
    setTimeout(() => {
      expect(app.isLoading).toBe(false);
      done();
    }, 1600);
  });

  it('should show scroll button when scrolled more than 300px', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    Object.defineProperty(window, 'pageYOffset', { configurable: true, value: 350 });
    app.onWindowScroll();
    expect(app.showScrollButton).toBe(true);
  });

  it('should hide scroll button when scrolled less than 300px', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    Object.defineProperty(window, 'pageYOffset', { configurable: true, value: 100 });
    app.onWindowScroll();
    expect(app.showScrollButton).toBe(false);
  });

  it('should scroll to section if element exists', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const mockElement = { scrollIntoView: jest.fn() };
    jest.spyOn(document, 'getElementById').mockReturnValue(mockElement as any);
    app.scrollToSection('sectionId');
    expect(mockElement.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('should not throw if section element does not exist', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    jest.spyOn(document, 'getElementById').mockReturnValue(null);
    expect(() => app.scrollToSection('missingId')).not.toThrow();
  });

  it('should not throw when scrollToTop is called', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    expect(() => app.scrollToTop()).not.toThrow();
  });

});