import { Topbar } from './topbar';

describe('Topbar', () => {
  let topbar: Topbar;

  beforeEach(() => {
    topbar = new Topbar();
  });

   describe('toggleSlider Method', () => {
    it('should toggle sliderOpen from false to true', () => {
      expect(topbar.sliderOpen).toBe(false);
      topbar.toggleSlider();
      expect(topbar.sliderOpen).toBe(true);
    });

    it('should toggle sliderOpen from true to false', () => {
      topbar.sliderOpen = true;
      topbar.toggleSlider();
      expect(topbar.sliderOpen).toBe(false);
    });
  });

  describe('downloadResume Method', () => {
    let createElementSpy: jest.SpyInstance;
    let appendChildSpy: jest.SpyInstance;
    let clickSpy: jest.SpyInstance;
    let removeChildSpy: jest.SpyInstance;
    let windowOpenSpy: jest.SpyInstance;
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;
    let link: any;

    beforeEach(() => {
      link = { click: jest.fn(), style: {}, download: '', href: '' };
      createElementSpy = jest.spyOn(document, 'createElement').mockReturnValue(link);
      appendChildSpy = jest.spyOn(document.body, 'appendChild').mockImplementation(() => link);
      removeChildSpy = jest.spyOn(document.body, 'removeChild').mockImplementation(() => link);
      windowOpenSpy = jest.spyOn(window, 'open').mockReturnValue(null);
      consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('should create a link and trigger download', () => {
      topbar.downloadResume();
      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(link.href).toBe('darshan_bopalkar-8007981191.pdf');
      expect(link.download).toBe('darshan_bopalkar-8007981191.pdf');
      expect(appendChildSpy).toHaveBeenCalledWith(link);
      expect(link.click).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalledWith(link);
      expect(consoleLogSpy).toHaveBeenCalledWith('Download initiated for:', 'darshan_bopalkar-8007981191.pdf');
    });

    it('should open resume in new tab if error occurs', () => {
      appendChildSpy.mockImplementation(() => {
        throw new Error('Test error');
      });
      topbar.downloadResume();
      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(windowOpenSpy).toHaveBeenCalledWith('darshan_bopalkar-8007981191.pdf', '_blank');
    });
  });
});
