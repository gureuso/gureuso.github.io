# frozen_string_literal: true

# 페이지 로딩 최적화
# 1) thumb_url: assets/images/thumbs/<slug>.webp 작은 썸네일이 있으면 그 경로를, 없으면 원본 thumbnail을 반환
# 2) 글 본문 이미지·iframe에 loading="lazy" decoding="async"를 붙임 (첫 이미지는 바로 로드)
module PerformanceFilters
  def thumb_url(post)
    return nil unless post
    site = @context.registers[:site]
    slug = post["slug"]
    small = "/assets/images/thumbs/#{slug}.webp"
    File.exist?(File.join(site.source, small)) ? small : post["thumbnail"]
  end
end
Liquid::Template.register_filter(PerformanceFilters)

Jekyll::Hooks.register :posts, :post_convert do |post|
  index = 0
  post.content = post.content.gsub(/<(img|iframe)\b(?![^>]*\bloading=)/) do
    tag = Regexp.last_match(1)
    index += 1 if tag == "img"
    if tag == "img" && index == 1
      "<img decoding=\"async\""
    elsif tag == "img"
      "<img loading=\"lazy\" decoding=\"async\""
    else
      "<iframe loading=\"lazy\""
    end
  end
end
