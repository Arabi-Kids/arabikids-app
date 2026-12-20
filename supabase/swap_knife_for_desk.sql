-- Kaf (P22) middle word: knife -> desk (owner asked: nothing sharp for kids).
-- Apply together with the deploy that maps P22.mid to the desk picture.
update content_items
   set data = jsonb_set(data, '{middle}', '"مَكْتَب (desk)"')
 where id = 'P22';
-- The clip must be re-recorded (new Gemini voice) before it goes live.
update audio_assets
   set script_text = 'مَكْتَب'
 where id = 'P22.mid.ar';
