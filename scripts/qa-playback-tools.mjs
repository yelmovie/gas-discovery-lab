import assert from 'node:assert/strict';

export async function checkPlaybackTools(page,visible){
  const play=page.locator('.autoplay-button'),speed=page.locator('.playback-speed select');
  for(const control of [play,speed]){
    await control.waitFor({state:'attached'});
    assert.equal(await control.isVisible(),visible);
    assert.equal(await control.isEnabled(),visible);
  }
  assert.equal(await page.getByRole('combobox',{name:'자동재생 속도'}).count(),Number(visible));
  assert.equal(await page.locator('.utility-tools .buddy-button').isVisible(),true);
  assert.equal(await page.locator('.activity-screen').getAttribute('data-playback'),'idle');
}

// Use the classroom switch, leaving access to locked stages and the student's save unchanged.
export async function togglePlaybackTools(page,visible){
  await page.getByRole('button',{name:'설정',exact:true}).click();
  for(const name of ['교사용 가이드','교사용 도구'])await page.getByText(name,{exact:true}).click();
  const control=page.getByRole('switch',{name:'자동재생 버튼 표시'});
  assert.equal(await control.getAttribute('aria-checked'),String(!visible));
  await control.click();
  assert.equal(await control.getAttribute('aria-checked'),String(visible));
  await page.getByRole('button',{name:'닫기',exact:true}).click();
  await checkPlaybackTools(page,visible);
}
