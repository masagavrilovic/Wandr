import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PollsTab } from './polls-tab';

describe('PollsTab', () => {
  let component: PollsTab;
  let fixture: ComponentFixture<PollsTab>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PollsTab],
    }).compileComponents();

    fixture = TestBed.createComponent(PollsTab);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
