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

# SEO
# 1) 글의 thumbnail을 og:image / twitter:image 로 사용 (image를 따로 지정하지 않은 경우)
# 2) "01", "kotlin-summary-01" 처럼 번호뿐인 이미지 alt를 "글 제목 - 이미지 1"로 바꿔 검색엔진·스크린리더에 의미 전달
Jekyll::Hooks.register :posts, :pre_render do |post|
  thumb = post.data["thumbnail"]
  default_image = post.site.config.dig("logo")
  if thumb && (post.data["image"].nil? || post.data["image"] == default_image)
    post.data["image"] = thumb
  end
end

Jekyll::Hooks.register :posts, :post_convert do |post|
  title = post.data["title"].to_s.gsub(/["<>&]/, "")
  post.content = post.content.gsub(/(<img\b[^>]*\balt=")(?:[\w-]+-)?(\d+)(")/) do
    "#{Regexp.last_match(1)}#{title} - 이미지 #{Regexp.last_match(2).to_i}#{Regexp.last_match(3)}"
  end
end
