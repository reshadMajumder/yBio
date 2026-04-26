from rest_framework import serializers
from .models import User, Profile, Block, AIPageDesign
from django.contrib.auth.password_validation import validate_password


BLOCK_TYPES = ('link', 'text', 'image', 'video', 'header', 'separator', 'socials')


class StyleSerializer(serializers.Serializer):
    backgroundColor = serializers.CharField(required=False, allow_blank=True)
    textColor = serializers.CharField(required=False, allow_blank=True)
    borderRadius = serializers.CharField(required=False, allow_blank=True)
    textAlign = serializers.ChoiceField(required=False, choices=('left', 'center', 'right', 'justify'))


class GeneratedBlockContentSerializer(serializers.Serializer):
    styles = StyleSerializer(required=False)


class GeneratedBlockSerializer(serializers.Serializer):
    block_type = serializers.ChoiceField(choices=BLOCK_TYPES)
    order = serializers.IntegerField(min_value=0)
    content = serializers.DictField()


class GeneratedProfileSerializer(serializers.Serializer):
    title = serializers.CharField(required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    avatar_url = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    theme = serializers.ChoiceField(choices=('light', 'dark'))


class GeneratedDesignSerializer(serializers.Serializer):
    summary = serializers.CharField(required=False, allow_blank=True)
    profile = GeneratedProfileSerializer()
    blocks = GeneratedBlockSerializer(many=True)


class AIDesignPromptSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=2000, trim_whitespace=True)


class ApplyDesignSerializer(GeneratedDesignSerializer):
    pass


class AIHTMLPromptSerializer(serializers.Serializer):
    prompt = serializers.CharField(max_length=4000, trim_whitespace=True)


class AIPageDesignSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIPageDesign
        fields = ('id', 'prompt', 'summary', 'html', 'css', 'is_active', 'created_at')
        read_only_fields = ('id', 'is_active', 'created_at')


class AIPageDesignListSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIPageDesign
        fields = ('id', 'prompt', 'summary', 'is_active', 'created_at')


class ApplyAIHTMLDesignSerializer(serializers.Serializer):
    design_id = serializers.IntegerField(min_value=1)

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email')

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ('username', 'password', 'email')

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password']
        )
        # Create an empty profile for the new user
        Profile.objects.create(user=user)
        return user

class BlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = Block
        fields = ('id', 'block_type', 'content', 'order', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_at', 'updated_at')

class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    blocks = BlockSerializer(many=True, read_only=True)
    ai_html = serializers.SerializerMethodField()
    ai_css = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ('id', 'username', 'title', 'bio', 'avatar_url', 'theme', 'render_mode', 'blocks', 'ai_html', 'ai_css')

    def get_ai_html(self, obj):
        active_design = obj.ai_designs.filter(is_active=True).first()
        return active_design.html if active_design else ''

    def get_ai_css(self, obj):
        active_design = obj.ai_designs.filter(is_active=True).first()
        return active_design.css if active_design else ''
